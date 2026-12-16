import type { NextConfig } from "next";

// Sitio 100 % estatico: `npm run build` deja todo en web/out/.
// En GitHub Pages el sitio vive en /<repositorio>/; el flujo de publicacion
// pasa esa ruta en PAGES_BASE_PATH. En local y en Vercel queda vacia.
const nextConfig: NextConfig = {
  output: "export",
  basePath: process.env.PAGES_BASE_PATH || undefined,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
