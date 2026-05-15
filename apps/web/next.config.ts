import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  transpilePackages: ["@grupi/api-contracts", "@grupi/shared-types", "@grupi/ui"],
};

export default nextConfig;
