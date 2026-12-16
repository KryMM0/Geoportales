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

## Ejecutar en local

Requiere Node.js 20.9 o superior.

```bash
cd web
npm install
npm run dev      # http://localhost:3100
```

## Publicar en Vercel

Importar el repositorio y elegir `web` como **Root Directory**. El sitio es
estático y no necesita variables de entorno.

## Datos

Fuente: CNE, resultados **preliminares** con corte al 1 de diciembre de 2026. Los
territorios con 20 % o más de actas pendientes se señalan. El cantón Sevilla Don
Bosco aparece en las tablas, pero no en el mapa, porque la cartografía no incluye
su polígono.
