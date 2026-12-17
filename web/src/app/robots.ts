import type { MetadataRoute } from "next";
import { BASE_PATH, SITE_URL } from "@/lib/site";

export const dynamic = "force-static";
export const revalidate = false;

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: [
          "/api/",
          "/observability/",
          "/monetizacao/",
          "/_next/",
          "/static/",
          "/manifest.webmanifest",
          "/sw.js",
          "/workbox-",
          "/favicon.ico",
          "/favicon.svg",
          "/icons/",
          "/rooms/banners/",
          "/splash-icon.png",
          "/screenshot-narrow.png",
        ],
      },
      {
        userAgent: "GPTBot",
        disallow: "/",
      },
      {
        userAgent: "ChatGPT-User",
        disallow: "/",
      },
      {
        userAgent: "CCBot",
        disallow: "/",
      },
      {
        userAgent: "anthropic-ai",
        disallow: "/",
      },
      {
        userAgent: "Claude-Web",
        disallow: "/",
      },
    ],
    sitemap: new URL(`${BASE_PATH}/sitemap.xml`, SITE_URL).toString(),
    host: new URL(SITE_URL).host,
  };
}
