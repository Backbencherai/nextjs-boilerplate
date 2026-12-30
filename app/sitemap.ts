import type { MetadataRoute } from "next";
import { site } from "@/lib/site";
import { guides, pathOf } from "@/lib/guides";
import { sports } from "@/lib/sports";

export default function sitemap(): MetadataRoute.Sitemap {
  return ["/", ...new Set([...sports.map((s) => s.slug), ...Object.keys(guides)].map(pathOf))].map((p) => ({ url: site.url + p }));
}
