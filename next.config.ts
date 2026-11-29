import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: ["@prisma/client", "prisma"],
  transpilePackages: ["swagger-ui-react"],
};

export default nextConfig;
