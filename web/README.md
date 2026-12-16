# web

Aplicación Next.js del geoportal. La documentación del proyecto está en el
[README principal](../README.md) y la técnica en
[ARQUITECTURA.md](../ARQUITECTURA.md).

```bash
npm install
npm run dev      # http://localhost:3100
npm run build
```

Los datos ya vienen en `public/datos/`. Para regenerarlos:
`python ../scripts/preparar_datos.py`.
