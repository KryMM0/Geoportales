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
   ├─ public/datos/              # salida del pipeline (no se versiona)
   └─ src/
      ├─ app/                    # layout, página, estilos
      ├─ components/             # mapa, tablas, ranking, leyenda, KPIs
      └─ lib/                    # tipos, colores, formato, carga de datos
```

## Requisitos

- Node.js 20+ (probado con 26.14) y npm.
- Python 3.10+ con `shapely` (el pipeline usa solo `sqlite3` de la biblioteca
  estándar para leer el GeoPackage; no necesita GDAL ni geopandas).

## Puesta en marcha

```bash
# 1. Generar los datos estáticos (crea web/public/datos/)
python scripts/preparar_datos.py

# 2. Instalar y levantar la web
cd web
npm install
npm run dev            # http://localhost:3100
```

`npm run build` genera la compilación de producción y `npm start` la sirve.

### Notas de Windows

Si PowerShell bloquea `npm.ps1`, invoca `cmd /c npm run dev`.

## Qué muestra

- **Mapa coroloplético** por cantón (alcaldes) o provincia (prefectos), con tres
  formas de colorear: organización ganadora, margen sobre el segundo y
  participación.
- **Indicadores**: territorios con resultados, votos válidos, participación
  ponderada y organización líder.
- **Detalle del territorio**: ganador, margen, tabla completa de candidatos y
  avance del escrutinio (actas válidas, con novedad, pendientes).
- **Top**: ranking de cantones/provincias por votos, por margen o alfabético,
  con búsqueda y exportación a CSV.
- **Organizaciones**: victorias, votos y porcentaje por organización, con la
  lista de territorios ganados.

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
- El voto en el exterior (`PRO-26/27/28` y 39 "cantones" de países) aparece en
  tablas y rankings, pero no en el mapa porque no tiene polígono.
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

El repositorio está listo para subirse a GitHub (sin datos ni secretos). Para
desplegar hay dos caminos:

1. **Estático**: `output: "export"` en `web/next.config.ts`, `npm run build` y
   publicar `web/out/` en GitHub Pages, Netlify o cualquier CDN.
2. **Servidor**: desplegar `web/` en Vercel o similar y, si se adopta PostGIS,
   añadir las variables de entorno en el panel del proveedor (nunca en el repo).
