import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The root layout lives in app/[lang], so unknown addresses need their own page.
  experimental: { globalNotFound: true },
};

export default nextConfig;
