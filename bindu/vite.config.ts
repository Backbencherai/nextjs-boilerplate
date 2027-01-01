import { readFileSync } from "node:fs";
import { defineConfig, type Plugin } from "vite";
import preact from "@preact/preset-vite";

/** the first page works by itself, long before the program is there. It borrows its fire from the same file */
const fire: Plugin = { name: "fire", transformIndexHtml: { order: "pre", handler: (html) => html.replace(/\/\*(\w+\.glsl)\*\//g, (_, f: string) => readFileSync(new URL(`./src/world/${f}`, import.meta.url), "utf8").replace(/\/\/.*$/gm, "").replace(/\s*\n\s*/g, "")) } };

export default defineConfig({
  plugins: [preact(), fire],
  // two servers at once (for pictures of the pages) must not share their notes
  cacheDir: process.env.CACHE || "node_modules/.vite",
  server: { host: "127.0.0.1" },
  build: { target: "es2022", assetsInlineLimit: 0, cssCodeSplit: false, modulePreload: false, chunkSizeWarningLimit: 2000 },
});
