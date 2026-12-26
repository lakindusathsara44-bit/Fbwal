import { defineConfig } from "vite";

export default defineConfig({
  // GitHub Pages hosts this project under /Fbwal/, while local/dev hosting uses /.
  base: process.env.GITHUB_ACTIONS ? "/Fbwal/" : "/",
  server: {
    host: "0.0.0.0",
    port: 5173,
    strictPort: true,
    proxy: {
      "/api/auth": {
        target: "http://127.0.0.1:3000",
        changeOrigin: false
      },
      "/healthz": {
        target: "http://127.0.0.1:3000",
        changeOrigin: false
      }
    }
  }
});
