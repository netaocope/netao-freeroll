import { afterEach, describe, expect, it, vi } from "vitest";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetModules();
});

describe("site URL and sitemap", () => {
  it("uses the official domain when NEXT_PUBLIC_SITE_URL is empty", async () => {
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "");

    const { SITE_URL } = await import("./site");
    const { default: sitemap } = await import("../app/sitemap");
    const { POKER_ROOMS } = await import("./types");

    expect(SITE_URL).toBe("https://netaocope.github.io/netao-freeroll");
    const urls = sitemap().map(({ url }) => url);
    const expectedRooms = POKER_ROOMS.map(
      (room) =>
        `https://netaocope.github.io/netao-freeroll/rooms/${encodeURIComponent(room)}`,
    );
    expect(urls).toEqual([
      "https://netaocope.github.io/netao-freeroll/",
      ...expectedRooms,
      "https://netaocope.github.io/netao-freeroll/privacidade",
      "https://netaocope.github.io/netao-freeroll/termos-de-uso",
      "https://netaocope.github.io/netao-freeroll/contato",
    ]);
    // Garantia estrutural: 1 home + todas as salas + 3 páginas legais.
    expect(urls.length).toBe(1 + POKER_ROOMS.length + 3);
    expect(new Set(urls).size).toBe(urls.length);
  });

  it("trims whitespace and trailing slashes from a configured URL", async () => {
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", " https://example.com/// ");

    const { SITE_URL } = await import("./site");

    expect(SITE_URL).toBe("https://example.com");
  });
});
