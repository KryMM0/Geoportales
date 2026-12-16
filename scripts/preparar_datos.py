"""
Prepara los datos del geoportal a partir de elecciones_2026.gpkg.

Lee el GeoPackage con sqlite3 (sin GDAL) y escribe en web/public/datos/:
  - provincias.geojson    24 poligonos
  - cantones.geojson      221 poligonos
  - territorios.json      resumen por territorio (tabla 'territorios')
  - resultados.json       candidatos de ALCALDE y PREFECTO
  - organizaciones.json   agregados por organizacion politica
  - meta.json             totales, corte del CNE y cobertura

Repetible: sobrescribe la salida. El GPKG no se modifica.

Uso:
  python scripts/preparar_datos.py
"""

from __future__ import annotations

import json
import sqlite3
import sys
from collections import defaultdict
from datetime import datetime, timezone
from pathlib import Path

from shapely import wkb as shapely_wkb
from shapely.geometry import mapping

RAIZ = Path(__file__).resolve().parent.parent
GPKG = RAIZ / "elecciones_2026.gpkg"
CSV = RAIZ / "resultados.csv"
SALIDA = RAIZ / "web" / "public" / "datos"

DECIMALES = 5  # ~1 m en EPSG:4326

# dignidades que usa el tablero
DIGNIDADES = {17: "PREFECTO", 18: "ALCALDE"}


# --------------------------------------------------------------------------
# Geometrias
# --------------------------------------------------------------------------

def geometria_gpkg(blob: bytes):
    """Convierte el blob de geometria de GeoPackage (cabecera + WKB) a GeoJSON."""
    if blob[:2] != b"GP":
        raise ValueError("geometria sin cabecera GeoPackage")
    flags = blob[3]
    little = bool(flags & 0x01)
    envelope = (flags >> 1) & 0x07
    tam_env = {0: 0, 1: 32, 2: 48, 3: 48, 4: 64}[envelope]
    offset = 8 + tam_env
    geom = shapely_wkb.loads(blob[offset:])
    return redondear(mapping(geom), DECIMALES)


def redondear(obj, nd):
    if isinstance(obj, float):
        return round(obj, nd)
    if isinstance(obj, (list, tuple)):
        return [redondear(v, nd) for v in obj]
    if isinstance(obj, dict):
        return {k: redondear(v, nd) for k, v in obj.items()}
    return obj


def leer_capa(con: sqlite3.Connection, tabla: str, campos: list[str]):
    features = []
    sql = f"select {', '.join(campos)}, geom from {tabla} order by fid"
    for fila in con.execute(sql):
        props = dict(zip(campos, fila[:-1]))
        features.append(
            {
                "type": "Feature",
                "properties": props,
                "geometry": geometria_gpkg(fila[-1]),
            }
        )
    return {"type": "FeatureCollection", "features": features}


# --------------------------------------------------------------------------
# Tablas de resultados
# --------------------------------------------------------------------------

def leer_territorios(con: sqlite3.Connection):
    sql = """
        select COD_DIGNIDAD, NIVEL, ID, TERRITORIO, PROVINCIA, CANTON,
               CANDIDATO_1, ORGANIZACION_1, VOTOS_1, PORC_1,
               CANDIDATO_2, ORGANIZACION_2, VOTOS_2, PORC_2,
               N_OPCIONES, VOTOS_VALIDOS, NULOS, BLANCOS, SUFRAGANTES,
               ELECTORES, PARTICIPACION, ACTAS_VALIDAS, ACTAS_NOVEDAD,
               ACTAS_PENDIENTES, CORTE_CNE
        from territorios
        where (COD_DIGNIDAD = 17 and NIVEL = 'PROVINCIA')
           or (COD_DIGNIDAD = 18 and NIVEL = 'CANTON')
        order by COD_DIGNIDAD, NIVEL, ID
    """
    cols = [d[0] for d in con.execute(sql).description]
    salida = {"PROVINCIA": {}, "CANTON": {}}
    for fila in con.execute(sql):
        d = dict(zip(cols, fila))
        nivel = d.pop("NIVEL")
        d.pop("COD_DIGNIDAD")
        salida[nivel][d["ID"]] = d
    return salida


def leer_resultados(con: sqlite3.Connection):
    sql = """
        select COD_DIGNIDAD, NIVEL, ID, TERRITORIO, PUESTO, CANDIDATO,
               ORGANIZACION, LISTAS, VOTOS, PORCENTAJE
        from resultados
        where (COD_DIGNIDAD = 17 and NIVEL = 'PROVINCIA')
           or (COD_DIGNIDAD = 18 and NIVEL = 'CANTON')
        order by COD_DIGNIDAD, NIVEL, ID, PUESTO
    """
    cols = [d[0] for d in con.execute(sql).description]
    por_dignidad = defaultdict(list)
    for fila in con.execute(sql):
        d = dict(zip(cols, fila))
        nombre = DIGNIDADES[d.pop("COD_DIGNIDAD")]
        d["ORG"] = (d.pop("ORGANIZACION") or "").strip()
        d["CANDIDATO"] = (d.pop("CANDIDATO") or "").strip()
        por_dignidad[nombre].append(d)
    return por_dignidad


def agregar_organizaciones(resultados):
    agregados = {}
    for dignidad, filas in resultados.items():
        nivel = "PROVINCIA" if dignidad == "PREFECTO" else "CANTON"
        por_org = defaultdict(
            lambda: {
                "organizacion": "",
                "votos": 0,
                "candidatos": 0,
                "victorias": 0,
                "segundos": 0,
                "territorios": set(),
                "territorios_ganados": [],
            }
        )
        votos_totales = 0
        for r in filas:
            if r["NIVEL"] != nivel:
                continue
            org = r["ORG"]
            a = por_org[org]
            a["organizacion"] = org
            a["votos"] += r["VOTOS"] or 0
            a["candidatos"] += 1
            a["territorios"].add(r["ID"])
            votos_totales += r["VOTOS"] or 0
            if r["PUESTO"] == 1:
                a["victorias"] += 1
                a["territorios_ganados"].append(
                    {"id": r["ID"], "nombre": r["TERRITORIO"]}
                )
            elif r["PUESTO"] == 2:
                a["segundos"] += 1

        lista = []
        for a in por_org.values():
            a["territorios"] = len(a["territorios"])
            a["territorios_ganados"].sort(key=lambda t: t["nombre"])
            a["porcentaje"] = round(100 * a["votos"] / votos_totales, 2) if votos_totales else 0
            lista.append(a)
        lista.sort(key=lambda a: (-a["victorias"], -a["votos"]))
        agregados[dignidad] = {
            "nivel": nivel,
            "votos_totales": votos_totales,
            "organizaciones": lista,
        }
    return agregados


def metadatos(con: sqlite3.Connection, provincias, cantones, resultados):
    def uno(sql):
        return con.execute(sql).fetchone()[0]

    cortes = [
        r[0]
        for r in con.execute(
            "select distinct CORTE_CNE from territorios where CORTE_CNE is not null order by 1"
        )
    ]
    return {
        "titulo": "Resultados electorales 2026",
        "subtitulo": "Elecciones seccionales y CPCCS - Ecuador, 29 de noviembre de 2026",
        "fuente": "CNE, resultados preliminares",
        "generado": datetime.now(timezone.utc).isoformat(timespec="seconds"),
        "corte_cne": cortes,
        "capas": {
            "provincias": len(provincias["features"]),
            "cantones": len(cantones["features"]),
        },
        "registros": {
            "resultados_alcalde": len(resultados.get("ALCALDE", [])),
            "resultados_prefecto": len(resultados.get("PREFECTO", [])),
        },
        "totales": {
            "votos_validos": uno(
                "select sum(VOTOS_VALIDOS) from territorios where COD_DIGNIDAD=18 and NIVEL='CANTON'"
            ),
            "territorios_alcalde": uno(
                "select count(*) from territorios where COD_DIGNIDAD=18 and NIVEL='CANTON'"
            ),
            "territorios_prefecto": uno(
                "select count(*) from territorios where COD_DIGNIDAD=17 and NIVEL='PROVINCIA'"
            ),
        },
    }


# --------------------------------------------------------------------------

def escribir(nombre: str, datos) -> int:
    SALIDA.mkdir(parents=True, exist_ok=True)
    ruta = SALIDA / nombre
    with ruta.open("w", encoding="utf-8") as f:
        json.dump(datos, f, ensure_ascii=False, separators=(",", ":"), allow_nan=False)
    return ruta.stat().st_size


def main() -> int:
    if not GPKG.exists():
        print(f"No existe {GPKG}", file=sys.stderr)
        return 1

    con = sqlite3.connect(f"file:{GPKG}?mode=ro", uri=True)
    provincias = leer_capa(con, "provincias", ["ID", "PROVINCIA"])
    cantones = leer_capa(con, "cantones", ["ID", "PROVINCIA", "CANTON", "CODCAN"])
    territorios = leer_territorios(con)
    resultados = leer_resultados(con)
    organizaciones = agregar_organizaciones(resultados)
    meta = metadatos(con, provincias, cantones, resultados)
    con.close()

    archivos = {
        "provincias.geojson": provincias,
        "cantones.geojson": cantones,
        "territorios.json": territorios,
        "resultados.json": resultados,
        "organizaciones.json": organizaciones,
        "meta.json": meta,
    }
    total = 0
    for nombre, datos in archivos.items():
        tam = escribir(nombre, datos)
        total += tam
        print(f"  {nombre:<22} {tam/1024:8.1f} KB")

    print(f"\n  total en {SALIDA.relative_to(RAIZ)}: {total/1024/1024:.2f} MB")
    print(f"  alcaldes: {len(resultados['ALCALDE'])} filas, "
          f"prefectos: {len(resultados['PREFECTO'])} filas")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
