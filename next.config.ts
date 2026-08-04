import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // pdf-parse (via pdfjs-dist) resolves a worker chunk from disk at
  // runtime; bundling it breaks that resolution under Turbopack's server
  // output. Keep it as a real require() against node_modules instead.
  serverExternalPackages: ["pdf-parse", "pdfjs-dist"],
};

export default nextConfig;
