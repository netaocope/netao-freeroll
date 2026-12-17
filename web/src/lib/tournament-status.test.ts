import { describe, expect, it } from "vitest";
import {
  getPasswordAvailabilityInfo,
  getTournamentStatus,
  hasPasswordOrOpenEntry,
  hasPasswordBeforeStart,
  isRegionRestricted,
  isTournamentActiveOrUpcoming,
} from "./tournament-status";

describe("tournament-status", () => {
  it("marks tournaments started within 60 minutes as late_registration", () => {
    const now = new Date("2026-11-29T20:25:00.000Z");
    const started25mAgo = "2026-11-29T20:00:00.000Z";

    expect(isTournamentActiveOrUpcoming(started25mAgo, now)).toBe(true);
    expect(getTournamentStatus(started25mAgo, now)).toEqual({
      status: "late_registration",
      label: "Possível registro tardio",
      detail: "~35 min restantes",
      remainingMinutes: 35,
    });
  });

  it("excludes tournaments started more than 60 minutes ago", () => {
    const now = new Date("2026-11-29T21:05:00.000Z");
    const started65mAgo = "2026-11-29T20:00:00.000Z";

    expect(isTournamentActiveOrUpcoming(started65mAgo, now)).toBe(false);
  });

  it("marks tournaments starting within 30 minutes as starting_soon", () => {
    const now = new Date("2026-11-29T19:45:00.000Z");
    const startsIn15m = "2026-11-29T20:00:00.000Z";

    expect(getTournamentStatus(startsIn15m, now)).toEqual({
      status: "starting_soon",
      label: "Começa em 15 min",
    });
  });

  it("shows unknown status when no evidence of future disclosure", () => {
    const now = new Date("2026-11-29T15:00:00.000Z"); // 12:00 BRT
    const startAt = "2026-11-29T23:00:00.000Z"; // 20:00 BRT

    const info = getPasswordAvailabilityInfo(
      { startAt, passwordStatus: "unknown", entryType: "password" },
      now,
    );

    expect(info.primary).toBe("Senha não divulgada");
    expect(info.detail).toBe("");
  });

  it("shows pending status when source indicates future disclosure but no specific time", () => {
    const now = new Date("2026-11-29T22:20:00.000Z"); // 19:20 BRT
    const startAt = "2026-11-29T23:00:00.000Z"; // 20:00 BRT

    const info = getPasswordAvailabilityInfo(
      { startAt, passwordStatus: "pending", entryType: "password" },
      now,
    );

    expect(info.primary).toBe("Senha não divulgada");
    expect(info.detail).toBe("");
  });

  it("shows a coherent state when late registration is open without a published password", () => {
    const now = new Date("2026-11-29T23:15:00.000Z"); // 20:15 BRT
    const startAt = "2026-11-29T23:00:00.000Z"; // 20:00 BRT

    const info = getPasswordAvailabilityInfo(
      { startAt, passwordStatus: "unknown", entryType: "password" },
      now,
    );

    expect(info.primary).toBe("Senha não divulgada");
    expect(info.detail).toBe("");
  });

  it("never surfaces a past release time once the tournament has started", () => {
    const now = new Date("2026-11-29T23:45:00.000Z"); // 20:45 BRT
    const startAt = "2026-11-29T23:00:00.000Z"; // 20:00 BRT
    const passwordAvailableAt = "2026-11-29T22:30:00.000Z"; // 19:30 BRT (past)

    const info = getPasswordAvailabilityInfo(
      { startAt, passwordStatus: "pending", passwordAvailableAt, entryType: "password" },
      now,
    );

    expect(info.primary).not.toMatch(/19:30/);
    expect(info.primary).toBe("Senha não divulgada");
  });

  it("shows the password when one is present in the record", () => {
    const now = new Date("2026-11-29T23:15:00.000Z"); // 20:15 BRT
    const startAt = "2026-11-29T23:00:00.000Z"; // 20:00 BRT

    const info = getPasswordAvailabilityInfo(
      { startAt, passwordStatus: "available", password: "ABC123", entryType: "password" },
      now,
    );

    expect(info.primary).toBe("Senha disponível");
  });

  it("treats CoinPoker Level Up as an open freeroll with no password required", () => {
    const now = new Date("2026-11-29T23:15:00.000Z"); // 20:15 BRT
    const startAt = "2026-11-29T23:00:00.000Z"; // 20:00 BRT

    const info = getPasswordAvailabilityInfo(
      { startAt, passwordStatus: "pending", room: "CoinPoker", name: "Level Up Freeroll", entryType: "password" },
      now,
    );

    expect(info.primary).toBe("Freeroll aberto");
    expect(hasPasswordOrOpenEntry({ room: "CoinPoker", name: "Level Up", buyInUsd: 0, password: null })).toBe(true);
    expect(info.detail).toBe("");
    expect(hasPasswordBeforeStart({ startAt, password: null, passwordStatus: "pending", room: "CoinPoker", name: "Level Up" })).toBe(true);
  });

  it("flags GGPoker Japan school freerolls as region-restricted", () => {
    expect(isRegionRestricted({ room: "GGPoker", name: "Japan school Freerolls $300 GTD" })).toBe(true);
    expect(isRegionRestricted({ room: "GGPoker", name: "Daily Freeroll" })).toBe(false);
  });

  it("shows 'Entrada por ticket' for ticket tournaments", () => {
    const now = new Date("2026-11-29T23:15:00.000Z");
    const startAt = "2026-11-29T23:00:00.000Z";

    const info = getPasswordAvailabilityInfo(
      { startAt, passwordStatus: "none", entryType: "ticket" },
      now,
    );

    expect(info.primary).toBe("Entrada por ticket");
    expect(info.detail).toBe("");
  });

  it("shows 'Entrada por convite' for invite tournaments", () => {
    const now = new Date("2026-11-29T23:15:00.000Z");
    const startAt = "2026-11-29T23:00:00.000Z";

    const info = getPasswordAvailabilityInfo(
      { startAt, passwordStatus: "none", entryType: "invite" },
      now,
    );

    expect(info.primary).toBe("Entrada por convite");
    expect(info.detail).toBe("");
  });

  it("excludes ticket/invite tournaments from password filter", () => {
    const now = new Date("2026-11-29T23:15:00.000Z");
    const startAt = "2026-11-29T23:00:00.000Z";

    const ticketInfo = getPasswordAvailabilityInfo(
      { startAt, passwordStatus: "none", entryType: "ticket", password: null },
      now,
    );
    const inviteInfo = getPasswordAvailabilityInfo(
      { startAt, passwordStatus: "none", entryType: "invite", password: null },
      now,
    );

    // These should not show as having a password available
    expect(ticketInfo.primary).not.toBe("Senha disponível");
    expect(inviteInfo.primary).not.toBe("Senha disponível");
  });
});
