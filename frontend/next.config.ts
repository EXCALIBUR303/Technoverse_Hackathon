import type { NextConfig } from "next";

const BACKEND = process.env.BACKEND_URL ?? "http://127.0.0.1:8000";

const nextConfig: NextConfig = {
  async rewrites() {
    if (process.env.VERCEL && !process.env.BACKEND_URL) return [];
    return [{ source: "/api/:path*", destination: `${BACKEND}/api/:path*` }];
  },
  // Tailwind v4 is wired through the turbopack loader by the scaffold (no postcss.config).
  turbopack: {
    rules: {
      "*.css": { loaders: ["@tailwindcss/turbopack"], as: "*.css" },
    },
  },
};

export default nextConfig;
