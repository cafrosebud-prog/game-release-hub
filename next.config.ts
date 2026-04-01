import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  env: {
    RAWG_API_KEY: process.env.RAWG_API_KEY,
  },
};

export default nextConfig;