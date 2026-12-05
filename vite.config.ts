import { defineConfig } from "vite";

const SERVER_PORT = Number(process.env.SERVER_PORT || 3001);

export default defineConfig({
  root: "client",
  publicDir: "public",
  build: { outDir: "../dist/client", emptyOutDir: true, chunkSizeWarningLimit: 1200 },
  server: {
    host: true, // listen on 0.0.0.0 so phones on the same Wi-Fi can open the dev server
    port: 5173,
    proxy: {
      // Socket.IO polling + WebSocket upgrades go to the Node game server
      "/socket.io": { target: `http://localhost:${SERVER_PORT}`, ws: true, changeOrigin: true },
      "/healthz": { target: `http://localhost:${SERVER_PORT}` },
    },
  },
});
