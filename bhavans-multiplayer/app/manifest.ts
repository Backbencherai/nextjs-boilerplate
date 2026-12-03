import type { MetadataRoute } from "next";

export const dynamic = "force-static";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "Sky for Two",
    short_name: "Sky for Two",
    description: "Adarsh ❤ Dewanshi: fly two planes together in one live sky, with the real sun, moon, weather, festivals and news. Any couple can make their own sky and share the code.",
    start_url: "/?source=app",
    scope: "/",
    display: "fullscreen",
    display_override: ["fullscreen", "standalone", "minimal-ui"],
    orientation: "any",
    background_color: "#0d1638",
    theme_color: "#0d1638",
    categories: ["games", "entertainment", "lifestyle"],
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "Fly now", url: "/fly/", icons: [{ src: "/icon-192.png", sizes: "192x192" }] },
      { name: "Nation game", url: "/nation/", icons: [{ src: "/icon-192.png", sizes: "192x192" }] },
    ],
  };
}
