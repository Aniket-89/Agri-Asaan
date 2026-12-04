import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  allowedDevOrigins: ["127.0.0.1", "192.168.1.2"],
  async headers() {
    return [
      {
        source: "/smart-crop-doctor-sw.js",
        headers: [{ key: "Service-Worker-Allowed", value: "/en/farmer" }],
      },
    ];
  },
  cacheComponents: true,
  partialPrefetching: true,
  transpilePackages: ["@agri/shared"],
  agentRules: false,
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
