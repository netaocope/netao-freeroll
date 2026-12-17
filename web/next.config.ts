import type { NextConfig } from "next";

const isCustomDomain =
  process.env.NEXT_PUBLIC_SITE_URL?.includes("senhasfreeroll.com") === true;
const basePath = isCustomDomain ? "" : "/netao-freeroll";

const nextConfig: NextConfig = {
  output: "export",
  basePath,
  assetPrefix: basePath,
  trailingSlash: true,
  images: {
    unoptimized: true,
    dangerouslyAllowSVG: true,
    contentSecurityPolicy: "default-src 'self'; script-src 'none'; sandbox;",
    contentDispositionType: "attachment",
  },
};

export default nextConfig;