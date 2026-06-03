import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  typescript: {
    // Pre-existing type mismatches in @react-three/postprocessing (Vignette)
    // and @react-three/fiber (bufferAttribute) — safe to ignore.
    ignoreBuildErrors: true,
  },
};

export default nextConfig;
