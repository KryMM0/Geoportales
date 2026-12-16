# Geoportal de resultados electorales 2026

Mapa interactivo de las elecciones seccionales y del CPCCS de Ecuador
(29 de noviembre de 2026), con resultados de **alcaldes por cantón** y
**prefectos por provincia**, más rankings por territorio y por organización
política.

El proyecto funciona **sin base de datos**: un script de Python lee el GeoPackage
original y genera archivos JSON/GeoJSON estáticos que consumen la aplicación web.
La ruta con PostGIS queda preparada para cuando se necesite (ver más abajo).

---

## Estructura

```
ELECCIONES/
├─ elecciones_2026.gpkg          # dato original (no se versiona)
├─ resultados.csv                # export tabular del mismo dato (no se versiona)
├─ LEEME.txt                     # diccionario de campos y cobertura
├─ scripts/
│  ├─ preparar_datos.py          # GPKG -> web/public/datos/*.json  (ruta local)
│  └─ cargar_postgis.py          # GPKG/CSV -> PostGIS (ruta servidor, opcional)
├─ db/migrations/001_esquema.sql # esquema PostGIS + vistas de ranking
└─ web/                          # Next.js 16 + Tailwind + Leaflet
   ├─ public/datos/              # salida del pipeline (se versiona)
   └─ src/
      ├─ app/                    # layout, página, estilos
      ├─ components/             # mapa, tablas, ranking, leyenda, KPIs
      └─ lib/                    # tipos, colores, formato, carga de datos
```

## Requisitos

- Node.js 20+ (probado con 26.14) y npm.
- Python 3.10+ con `shapely`, solo para regenerar los datos (el pipeline usa solo `sqlite3` de la biblioteca
  estándar para leer el GeoPackage; no necesita GDAL ni geopandas).

## Puesta en marcha

```bash
cd web
npm install
npm run dev            # http://localhost:3100
```

`npm run build` genera el sitio en `web/out/` y `npm start` lo sirve.

Para actualizar los datos, coloca el nuevo `elecciones_2026.gpkg` en la raíz:

```bash
pip install -r scripts/requirements.txt
python scripts/preparar_datos.py
```

### Notas de Windows

Si PowerShell bloquea `npm.ps1`, invoca `cmd /c npm run dev`.

## Qué muestra

- **Mapa coroloplético** por cantón (alcaldes) o provincia (prefectos), con tres
  formas de colorear: organización ganadora, margen sobre el segundo y
  participación.
- **Mapa base**: claro o satelital (Esri World Imagery, sin clave).
- **Indicadores**: territorios con resultados, votos válidos, participación
  ponderada y organización líder.
- **Detalle del territorio**: ganador, margen, tabla completa de candidatos y
  avance del escrutinio (actas válidas, con novedad, pendientes).
- **Top**: 10, 25, 50 o todos los alcaldes (por cantón) o prefectos (por
  provincia), por votos, porcentaje, margen o más reñidos; con filtros por
  provincia y organización, y descarga en CSV.
- **Organizaciones**: top por victorias o votos. Al elegir una se resalta en el
  mapa y se ven sus candidatos más votados y los territorios que ganó.
- **Más votado**: alcalde y prefecto con más votos del país y los cuatro que les
  siguen, por total de votos o por porcentaje. Al tocar uno se abre en el mapa.

## Contrato de datos

`scripts/preparar_datos.py` produce seis archivos en `web/public/datos/`:

| Archivo               | Contenido                                                        |
| --------------------- | ---------------------------------------------------------------- |
| `meta.json`           | título, fuente, fecha de corte, conteos y totales                 |
| `territorios.json`    | un registro por territorio y nivel (`PROVINCIA`, `CANTON`)        |
| `resultados.json`     | candidatos por territorio y dignidad (`ALCALDE`, `PREFECTO`)      |
| `organizaciones.json` | agregado por organización y dignidad                              |
| `provincias.geojson`  | 24 provincias del continente y Galápagos                          |
| `cantones.geojson`    | 221 cantones con polígono                                         |

Los tipos están declarados en `web/src/lib/tipos.ts`; si cambia el pipeline hay
que actualizar ambos lados.

### Decisiones de datos

- La llave de unión es `ID` (`PRO-n`, `CAN-n`, `PAR-n`, `CIR-n-k`, `NAC`).
- Solo se publican las dignidades 17 (prefecto) y 18 (alcalde).
- El voto en el exterior no aparece: solo existe para el CPCCS, que este
  geoportal no publica.
- Galápagos no tiene resultados de prefecto y Sevilla Don Bosco
  (`CAN-927`) no tiene polígono; la interfaz lo indica en vez de inventar datos.

## Seguridad

La aplicación es 100 % estática: **ninguna llave viaja al navegador**. La ruta
PostGIS lee `DATABASE_URL` desde `.env.supabase`, archivo que está en
`.gitignore`. Nunca se versionan `.env`, credenciales ni los datos originales
(`*.gpkg`, `*.csv`).

## Ruta PostGIS (opcional)

Para migrar a base de datos:

```bash
psql "$DATABASE_URL" -f db/migrations/001_esquema.sql
python scripts/cargar_postgis.py            # falla si las tablas tienen filas
python scripts/cargar_postgis.py --reemplazar
```

El esquema incluye las vistas `v_ganadores_alcalde`, `v_ganadores_prefecto` y
`v_top_organizaciones`, equivalentes a los agregados que hoy calcula el pipeline.

## Publicación

El repositorio no contiene claves ni los archivos originales.

1. **GitHub Pages**: en Settings > Pages elegir **GitHub Actions** como origen y
   luego ejecutar Actions > Sitio > Run workflow. Con un repositorio privado,
   Pages requiere un plan de pago.
2. **Vercel**: importar el repositorio con `web` como carpeta raíz. No necesita
   variables de entorno.
