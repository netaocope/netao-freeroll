import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "export",
  basePath: "/netao-freeroll",
  assetPrefix: "/netao-freeroll",
  trailingSlash: true,
  images: {
    unoptimized: true,
    dangerouslyAllowSVG: true,
    contentSecurityPolicy: "default-src 'self'; script-src 'none'; sandbox;",
    contentDispositionType: "attachment",
  },
};

export default nextConfig;