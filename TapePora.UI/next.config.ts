import type { NextConfig } from "next";

const API_URL = process.env.API_URL ?? "http://localhost:5000";

const nextConfig: NextConfig = {
  // para probar desde el celu en la misma red wifi (solo afecta al modo dev)
  allowedDevOrigins: ["192.168.*.*"],
  async rewrites() {
    return [
      { source: "/api/:path*", destination: `${API_URL}/api/:path*` },
      // fotos subidas servidas por el backend (UseStaticFiles) en /fotos
      { source: "/fotos/:path*", destination: `${API_URL}/fotos/:path*` },
    ];
  },
  turbopack: {
    root: process.cwd(),
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
