import type { MetadataRoute } from "next";
import { site } from "@/lib/site";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: site.name, short_name: "Sports Infra", description: "Sports court, turf and arena construction across India.",
    start_url: "/", display: "browser", background_color: "#0a1b33", theme_color: "#0a1b33",
    icons: [{ src: "/icon-192.png", sizes: "192x192", type: "image/png" }, { src: "/icon-512.png", sizes: "512x512", type: "image/png" }, { src: "/icon-mask.png", sizes: "512x512", type: "image/png", purpose: "maskable" }],
  };
}
