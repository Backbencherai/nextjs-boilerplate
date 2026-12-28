import { defineConfig } from "vite";
import preact from "@preact/preset-vite";

export default defineConfig({
  plugins: [preact()],
  // two servers at once (for pictures of the pages) must not share their notes
  cacheDir: process.env.CACHE || "node_modules/.vite",
  server: { host: "127.0.0.1" },
  build: { target: "es2022", assetsInlineLimit: 0, cssCodeSplit: false, modulePreload: false, chunkSizeWarningLimit: 2000 },
});
