import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// The /api proxy lets the frontend call the FastAPI backend using same-origin
// relative URLs (fetch("/api/...")) during development. Vite forwards those to
// uvicorn on :8000, so we avoid hardcoding the backend host in the React code
// and sidestep CORS entirely in dev.
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      "/api": {
        target: "http://localhost:8000",
        changeOrigin: true,
      },
    },
  },
});
