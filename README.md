# Geoportal de resultados electorales 2026

Mapa interactivo de las elecciones seccionales de Ecuador (29 de noviembre de
2026): **alcaldes por cantón** y **prefectos por provincia**.

## Qué muestra

- **Mapa** por organización ganadora, margen o participación, con fondo claro o
  satelital (Esri).
- **Top** de alcaldes y prefectos por votos, porcentaje, margen o más reñidos,
  con filtros y descarga en CSV.
- **Organizaciones**: top por victorias o votos y resaltado en el mapa.
- **Más votado**: alcalde y prefecto con más votos del país.
- **Impugnaciones**: registro ciudadano por cantón o provincia, con su estado de
  revisión. No es un trámite oficial.

## Ejecutar en local

Requiere Node.js 20.9 o superior.

```bash
cd web
npm install
npm run dev      # http://localhost:3100
```

## Publicar en Vercel

Importar el repositorio y elegir `web` como **Root Directory**.

El mapa y los resultados no necesitan variables de entorno. Las impugnaciones se
guardan en Supabase, con avisos opcionales por Telegram, y leen estas, solo en el servidor (en local, en `web/.env.local`,
que Git ignora):

| Variable | Valor |
| --- | --- |
| `SUPABASE_URL` | dirección del proyecto |
| `SUPABASE_PUBLISHABLE_KEY` | clave publicable, nunca la secreta |
| `TELEGRAM_BOT_TOKEN` | token del bot, solo para los avisos |

## Datos

Fuente: CNE, resultados **preliminares** con corte al 1 de diciembre de 2026. Los
territorios con 20 % o más de actas pendientes se señalan. El cantón Sevilla Don
Bosco aparece en las tablas, pero no en el mapa, porque la cartografía no incluye
su polígono.
