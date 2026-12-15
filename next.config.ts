import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Builds a fully static site (plain HTML/JS/CSS in /out): works on Vercel, Netlify or any host.
  output: "export",
  images: { unoptimized: true },
};

export default nextConfig;
