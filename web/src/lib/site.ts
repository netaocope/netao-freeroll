import { BRAND } from "./brand";

const configuredSiteUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim();

export const SITE_URL = (
  configuredSiteUrl || "https://netaocope.github.io/netao-freeroll/"
).replace(/\/+$/, "");

export const BASE_PATH = configuredSiteUrl?.includes("senhasfreeroll.com")
  ? ""
  : "/netao-freeroll";
export const BRAND_NAME = BRAND.name;
export const BRAND_SHORT_NAME = BRAND.shortName;
export const BRAND_DESCRIPTION = BRAND.description;
export const CONTACT_EMAIL = BRAND.email;
export const TELEGRAM_URL = BRAND.telegramUrl;