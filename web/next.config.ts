import type { NextConfig } from "next";

// La pagina es estatica, pero /api/impugnaciones necesita servidor: por eso ya no
// se usa `output: "export"`.
const nextConfig: NextConfig = {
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
