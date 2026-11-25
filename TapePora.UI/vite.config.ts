import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      "/api": "http://localhost:5000",
      // las fotos de los reportes también están en el backend (wwwroot/fotos): las redirijo igual que /api
      "/fotos": "http://localhost:5000",
    },
  },
});
