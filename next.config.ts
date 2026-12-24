import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The browser tests build into their own folder, next to a running dev server.
  distDir: process.env.NEXT_DIST_DIR || ".next",
  transpilePackages: ["three"],
  images: {
    unoptimized: true,
  },
};

export default nextConfig;
