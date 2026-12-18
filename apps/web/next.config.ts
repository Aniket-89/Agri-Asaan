import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  transpilePackages: ["@agri/shared"],
  agentRules: false,
  // Browsers that ask for /favicon.ico get the brand's tab icon (ADR 0041).
  async rewrites() {
    return [{ source: "/favicon.ico", destination: "/pwa/favicon-32.png" }];
  },
  // The service worker is checked for updates on every visit (ADR 0041).
  async headers() {
    return [
      {
        source: "/sw.js",
        headers: [
          { key: "Cache-Control", value: "no-cache, no-store, must-revalidate" },
          { key: "Content-Type", value: "application/javascript; charset=utf-8" },
        ],
      },
    ];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
