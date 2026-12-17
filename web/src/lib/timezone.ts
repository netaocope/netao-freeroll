/**
 * Timezone utilities - Single source of truth for all timezone conversions.
 * Brazil is UTC-3 (no DST since 2019).
 */

export const BRAZIL_TIMEZONE = "America/Sao_Paulo";
export const BRAZIL_UTC_OFFSET_MINUTES = -3 * 60; // UTC-3

export const LATE_REG_WINDOW_MINUTES = 60;
export const LATE_REG_WINDOW_MS = LATE_REG_WINDOW_MINUTES * 60_000;
export const STARTING_SOON_WINDOW_MS = 30 * 60_000;

/**
 * Convert local time in any IANA timezone to UTC instant.
 * Uses Intl.DateTimeFormat to handle DST transitions correctly.
 */
export function zonedLocalToUtc(
  timeZone: string,
  year: number,
  month: number,
  day: number,
  hour: number,
  minute: number
): Date {
  const wallTime = Date.UTC(year, month - 1, day, hour, minute);
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(new Date(wallTime));
  const values = Object.fromEntries(parts.map(({ type, value }) => [type, value]));
  const representedAsUtc = Date.UTC(
    Number(values.year),
    Number(values.month) - 1,
    Number(values.day),
    Number(values.hour),
    Number(values.minute),
  );
  return new Date(wallTime - (representedAsUtc - wallTime));
}

/**
 * Convert Brazil local time (BRT) to UTC instant.
 * Brazil is UTC-3 with no DST since 2019.
 */
export function brtToUtc(
  year: number,
  month: number,
  day: number,
  hour: number,
  minute: number
): Date {
  return zonedLocalToUtc(BRAZIL_TIMEZONE, year, month, day, hour, minute);
}

/**
 * Get Brazil date parts (year, month, day) for a given UTC date.
 */
export function brazilParts(date: Date): Record<string, string> {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: BRAZIL_TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);
  return Object.fromEntries(parts.map(({ type, value }) => [type, value]));
}

/**
 * Get Brazil date key (YYYY-MM-DD) for a given UTC date.
 */
export function brazilDay(date: Date): string {
  const parts = brazilParts(date);
  return `${parts.year}-${parts.month}-${parts.day}`;
}

/**
 * Get Brazil hour (0-23) for a given UTC date.
 */
export function brazilHour(date: Date): number {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: BRAZIL_TIMEZONE,
    hour: "2-digit",
    hourCycle: "h23",
  }).formatToParts(date);
  const hourPart = parts.find((p) => p.type === "hour");
  return hourPart ? Number(hourPart.value) : 0;
}

/**
 * Check if two UTC dates fall on the same Brazil calendar day.
 */
export function isSameBrazilDay(a: Date, b: Date): boolean {
  return brazilDay(a) === brazilDay(b);
}

/**
 * Convert UTC date to Brazil local time components.
 */
export function utcToBrazilComponents(date: Date): {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
} {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: BRAZIL_TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(date);
  const values = Object.fromEntries(parts.map(({ type, value }) => [type, value]));
  return {
    year: Number(values.year),
    month: Number(values.month),
    day: Number(values.day),
    hour: Number(values.hour),
    minute: Number(values.minute),
  };
}

/**
 * Format a UTC date as Brazil time string (HH:mm BRT).
 */
export function formatBrTime(date: Date): string {
  return new Intl.DateTimeFormat("pt-BR", {
    timeZone: BRAZIL_TIMEZONE,
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(date);
}

/**
 * Format a UTC date as Brazil date string (DD/MM).
 */
export function formatBrDate(date: Date): string {
  return new Intl.DateTimeFormat("pt-BR", {
    timeZone: BRAZIL_TIMEZONE,
    day: "2-digit",
    month: "2-digit",
  }).format(date);
}

/**
 * Format a UTC date as Brazil weekday (e.g., "segunda-feira").
 */
export function formatBrWeekday(date: Date): string {
  return new Intl.DateTimeFormat("pt-BR", {
    timeZone: BRAZIL_TIMEZONE,
    weekday: "long",
  }).format(date);
}

/**
 * Alias for brtToUtc for backward compatibility.
 * @deprecated Use brtToUtc instead.
 */
export function brazilLocalToUtc(
  year: number,
  month: number,
  day: number,
  hour: number,
  minute: number
): Date {
  return brtToUtc(year, month, day, hour, minute);
}

/**
 * Check if a tournament is active or upcoming (within late registration window).
 */
export function isTournamentActiveOrUpcoming(
  startAt: string | Date,
  now = new Date(),
): boolean {
  const startMs = startAt instanceof Date ? startAt.getTime() : Date.parse(startAt);
  if (!Number.isFinite(startMs)) return false;
  return startMs > now.getTime() - LATE_REG_WINDOW_MS;
}

/**
 * Timezone aliases for parsing source timezone abbreviations.
 */
export const TIMEZONE_ALIASES: Record<string, string> = {
  kyiv: "Europe/Kyiv",
  kiev: "Europe/Kyiv",
  msk: "Europe/Moscow",
  cet: "Europe/Paris",
  cest: "Europe/Paris",
  brt: BRAZIL_TIMEZONE,
  brst: BRAZIL_TIMEZONE,
  gmt: "Etc/GMT",
  utc: "Etc/UTC",
  est: "America/New_York",
  edt: "America/New_York",
  pst: "America/Los_Angeles",
  pdt: "America/Los_Angeles",
};

/**
 * Resolve a timezone alias to IANA timezone.
 */
export function resolveTimezone(alias: string): string {
  return TIMEZONE_ALIASES[alias.toLowerCase()] ?? BRAZIL_TIMEZONE;
}

/**
 * Convert a local time in a source timezone to UTC, then to Brazil components.
 * Used when sources publish times in their local timezone (e.g., KYIV, MSK).
 */
export function sourceTimeToBrazilComponents(
  sourceTimezoneAlias: string,
  year: number,
  month: number,
  day: number,
  hour: number,
  minute: number
): {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
} {
  const ianaZone = resolveTimezone(sourceTimezoneAlias);
  const utc = zonedLocalToUtc(ianaZone, year, month, day, hour, minute);
  return utcToBrazilComponents(utc);
}
