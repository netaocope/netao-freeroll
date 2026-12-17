import type { MetadataRoute } from "next";
import { POKER_ROOMS } from "@/lib/types";
import { BASE_PATH, SITE_URL } from "@/lib/site";

export const dynamic = "force-static";
export const revalidate = false;

function getLastMod(): string {
  return new Date().toISOString();
}

export default function sitemap(): MetadataRoute.Sitemap {
  const lastmod = getLastMod();
  return [
    {
      url: new URL(`${BASE_PATH}/`, SITE_URL).toString(),
      lastModified: lastmod,
      changeFrequency: "daily",
      priority: 1,
    },
    ...POKER_ROOMS.map((room) => ({
      url: new URL(`${BASE_PATH}/rooms/${encodeURIComponent(room)}`, SITE_URL).toString(),
      lastModified: lastmod,
      changeFrequency: "hourly" as const,
      priority: 0.8,
    })),
    {
      url: new URL(`${BASE_PATH}/privacidade`, SITE_URL).toString(),
      lastModified: "2026-12-03",
      changeFrequency: "yearly",
      priority: 0.3,
    },
    {
      url: new URL(`${BASE_PATH}/termos-de-uso`, SITE_URL).toString(),
      lastModified: "2026-12-03",
      changeFrequency: "yearly",
      priority: 0.3,
    },
    {
      url: new URL(`${BASE_PATH}/contato`, SITE_URL).toString(),
      lastModified: "2026-12-03",
      changeFrequency: "monthly",
      priority: 0.4,
    },
  ];
}
