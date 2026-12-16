"""
Carga el contenido de elecciones_2026.gpkg en PostgreSQL + PostGIS.

Se usa cuando el tablero pase de "datos locales" a base de datos (Supabase).
No hace falta para la version local.

Requisitos:
  python -m venv .venv
  .venv\\Scripts\\pip install -r scripts/requirements.txt
  # completar .env.supabase (ver .env.supabase.example)

Uso:
  python scripts/cargar_postgis.py              # solo si las tablas estan vacias
  python scripts/cargar_postgis.py --reemplazar # vacia y vuelve a cargar

La cadena de conexion se toma de DATABASE_URL (pooler de sesion, puerto 5432).
Nunca se escribe una clave en este archivo.
"""

from __future__ import annotations

import os
import sqlite3
import sys
from pathlib import Path

from dotenv import load_dotenv
from shapely import wkb as shapely_wkb

RAIZ = Path(__file__).resolve().parent.parent
GPKG = RAIZ / "elecciones_2026.gpkg"

# origen en el GPKG -> destino en PostGIS
TERRITORIOS = [
    "COD_DIGNIDAD", "DIGNIDAD", "NIVEL", "ID", "TERRITORIO", "PROVINCIA",
    "CANTON", "CANDIDATO_1", "ORGANIZACION_1", "VOTOS_1", "PORC_1",
    "CANDIDATO_2", "ORGANIZACION_2", "VOTOS_2", "PORC_2", "N_OPCIONES",
    "VOTOS_VALIDOS", "NULOS", "BLANCOS", "SUFRAGANTES", "ELECTORES",
    "PARTICIPACION", "ACTAS_VALIDAS", "ACTAS_NOVEDAD", "ACTAS_PENDIENTES",
    "CORTE_CNE",
]

RESULTADOS = [
    "COD_DIGNIDAD", "DIGNIDAD", "NIVEL", "ID", "TERRITORIO", "PUESTO",
    "CANDIDATO", "ORGANIZACION", "LISTAS", "VOTOS", "PORCENTAJE",
]


def geometria(blob: bytes) -> bytes:
    """Devuelve el WKB limpio (sin la cabecera GeoPackage)."""
    flags = blob[3]
    envelope = (flags >> 1) & 0x07
    offset = 8 + {0: 0, 1: 32, 2: 48, 3: 48, 4: 64}[envelope]
    return bytes(shapely_wkb.dumps(shapely_wkb.loads(blob[offset:])))


def cargar_capas(src: sqlite3.Connection, cur):
    # provincias
    filas = [
        (row[0], row[1], geometria(row[2]))
        for row in src.execute(
            "select ID, PROVINCIA, geom from provincias order by fid"
        )
    ]
    cur.executemany(
        "insert into provincias (id, nombre, geom) "
        "values (%s, %s, extensions.ST_GeomFromWKB(%s, 4326))",
        filas,
    )
    print(f"  provincias: {len(filas)} filas")

    # cantones (CODPRO 1 -> PRO-1)
    filas = [
        (row[0], row[1], f"PRO-{row[2]}", row[3], geometria(row[4]))
        for row in src.execute(
            "select ID, CANTON, CODPRO, CODCAN, geom from cantones order by fid"
        )
    ]
    cur.executemany(
        "insert into cantones (id, nombre, provincia_id, codcan, geom) "
        "values (%s, %s, %s, %s, extensions.ST_GeomFromWKB(%s, 4326))",
        filas,
    )
    print(f"  cantones: {len(filas)} filas")


def cargar_tablas(src: sqlite3.Connection, cur):
    # territorios: los nombres coinciden con las columnas destino
    filas = list(src.execute(f"select {', '.join(TERRITORIOS)} from territorios"))
    cur.executemany(
        f"insert into territorios ({', '.join(c.lower() for c in TERRITORIOS)}) "
        f"values ({', '.join(['%s'] * len(TERRITORIOS))})",
        filas,
    )
    print(f"  territorios: {len(filas)} filas")

    # resultados: ID del origen va a territorio_id
    filas = list(src.execute(f"select {', '.join(RESULTADOS)} from resultados"))
    cur.executemany(
        "insert into resultados (cod_dignidad, dignidad, nivel, territorio_id, "
        "territorio, puesto, candidato, organizacion, listas, votos, porcentaje) "
        "values (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s)",
        filas,
    )
    print(f"  resultados: {len(filas)} filas")


def main() -> int:
    load_dotenv(RAIZ / ".env.supabase")
    dsn = os.environ.get("DATABASE_URL")
    if not dsn:
        print("Falta DATABASE_URL en .env.supabase", file=sys.stderr)
        return 1

    import psycopg

    reemplazar = "--reemplazar" in sys.argv
    src = sqlite3.connect(f"file:{GPKG}?mode=ro", uri=True)

    with psycopg.connect(dsn) as pg:
        pg.execute("set search_path = public, extensions")
        for tabla in ["provincias", "cantones", "territorios", "resultados"]:
            n = pg.execute(f"select count(*) from {tabla}").fetchone()[0]
            if n and not reemplazar:
                print(
                    f"{tabla} ya tiene {n} filas. "
                    "Usa --reemplazar si quieres recargar.",
                    file=sys.stderr,
                )
                return 2

        with pg.cursor() as cur:
            if reemplazar:
                cur.execute(
                    "truncate resultados, territorios, cantones, provincias "
                    "restart identity"
                )
            print("Cargando capas:")
            cargar_capas(src, cur)
            print("Cargando tablas:")
            cargar_tablas(src, cur)
        pg.commit()

    src.close()
    print("Listo.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
