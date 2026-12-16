import type { NextConfig } from "next";

// Sitio 100 % estatico: `npm run build` deja todo en web/out/.
const nextConfig: NextConfig = {
  output: "export",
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
