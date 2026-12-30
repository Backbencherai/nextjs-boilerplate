import type { MetadataRoute } from "next";
import { site } from "@/lib/site";
import { sports } from "@/lib/sports";

export default function sitemap(): MetadataRoute.Sitemap {
  return ["", ...sports.map((s) => `/sports/${s.slug}`)].map((p) => ({ url: site.url + p }));
}
