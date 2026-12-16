# web

Aplicación Next.js del geoportal. La documentación del proyecto está en el
[README principal](../README.md) y la técnica en
[ARQUITECTURA.md](../ARQUITECTURA.md).

```bash
npm install
npm run dev      # http://localhost:3100
npm run build
```

Los datos se generan antes con `python ../scripts/preparar_datos.py` y quedan en
`public/datos/` (no versionados).
