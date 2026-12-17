import type { FreerollTournament, EntryType } from "./types";
import {
  brazilDay,
  formatBrTime,
} from "./timezone";

export { brazilDay, isTournamentActiveOrUpcoming } from "./timezone";

export const LATE_REG_WINDOW_MINUTES = 60;
export const LATE_REG_WINDOW_MS = LATE_REG_WINDOW_MINUTES * 60_000;
export const STARTING_SOON_WINDOW_MS = 30 * 60_000;

export type TournamentStatus =
  | "late_registration"
  | "starting_soon"
  | "ended"
  | "upcoming";

export type TournamentStatusInfo = {
  status: TournamentStatus;
  label: string;
  detail?: string;
  remainingMinutes?: number;
};

export type PasswordAvailabilityInfo = {
  primary: string;
  detail: string;
};

export function isFreebuy(tournament: Pick<FreerollTournament, "name">): boolean {
  return /\bfree[\s-]*buy\b/i.test(tournament.name);
}

export function isNoPasswordRequired(
  tournament: {
    room?: string | null;
    name?: string | null;
    buyInUsd?: number | null;
    password?: string | null;
    entryType?: EntryType | null;
    openEntryConfirmed?: boolean | null;
  },
): boolean {
  if (tournament.password || tournament.entryType === "ticket" || tournament.entryType === "invite") return false;
  if (tournament.openEntryConfirmed) return true;
  const room = tournament.room?.toLowerCase();
  if (room === "partypoker") {
    const buyIn = tournament.buyInUsd ?? null;
    if (buyIn === null || buyIn === 0 || buyIn === 0.01) return true;
    return false;
  }
  if (room === "coinpoker") return /\blevel\s+up\b/i.test(tournament.name ?? "");
  if (room === "ggpoker" && /super\s*segundas/i.test(tournament.name ?? "")) return true;
  return false;
}

export function hasPasswordOrOpenEntry(
  tournament: Pick<FreerollTournament, "room" | "name" | "buyInUsd" | "password">,
): boolean {
  return Boolean(tournament.password?.trim()) || isNoPasswordRequired(tournament);
}

export function hasPasswordBeforeStart(
  tournament: Pick<FreerollTournament, "startAt" | "password" | "passwordStatus" | "passwordAvailableAt"> & {
    room?: string | null;
    name?: string | null;
  },
) {
  if (isNoPasswordRequired(tournament)) return true;
  if (tournament.passwordStatus === "available") return Boolean(tournament.password?.trim());
  if (tournament.passwordStatus === "none" || tournament.passwordStatus === "unknown") return true;
  if (tournament.passwordStatus !== "pending" || !tournament.passwordAvailableAt || !tournament.startAt) return false;
  const availableAt = Date.parse(tournament.passwordAvailableAt);
  const startsAt = Date.parse(tournament.startAt);
  return Number.isFinite(availableAt) && Number.isFinite(startsAt) && availableAt < startsAt;
}

export function getTournamentStatus(
  startAt: string | Date | null,
  now = new Date(),
): TournamentStatusInfo {
  if (!startAt) return { status: "upcoming", label: "Horário a confirmar" };
  const startMs = startAt instanceof Date ? startAt.getTime() : Date.parse(startAt);
  const nowMs = now.getTime();
  const diffMs = startMs - nowMs;

  if (diffMs <= 0 && diffMs > -LATE_REG_WINDOW_MS) {
    const elapsedMinutes = Math.floor(Math.abs(diffMs) / 60_000);
    const remainingMinutes = Math.max(1, LATE_REG_WINDOW_MINUTES - elapsedMinutes);
    return {
      status: "late_registration",
      label: "Possível registro tardio",
      detail: `~${remainingMinutes} min restantes`,
      remainingMinutes,
    };
  }

  if (!Number.isFinite(diffMs) || diffMs <= -LATE_REG_WINDOW_MS) {
    return { status: "ended", label: "Fora da janela da agenda" };
  }

  if (diffMs > 0 && diffMs <= STARTING_SOON_WINDOW_MS) {
    const startsInMinutes = Math.ceil(diffMs / 60_000);
    return {
      status: "starting_soon",
      label: startsInMinutes <= 1 ? "Começa agora" : `Começa em ${startsInMinutes} min`,
    };
  }

  return {
    status: "upcoming",
    label: "Agendado",
  };
}

export function getPasswordAvailabilityInfo(
  tournament: Pick<
    FreerollTournament,
    "startAt" | "passwordStatus" | "passwordAvailableAt" | "entryType"
  > & { password?: string | null; room?: string | null; name?: string | null },
  now = new Date(),
): PasswordAvailabilityInfo {
  const startMs = tournament.startAt ? Date.parse(tournament.startAt) : NaN;
  const nowMs = now.getTime();
  const hasPassword = Boolean(tournament.password?.trim());

  if (hasPassword) {
    return { primary: "Senha disponível", detail: "" };
  }

  if (tournament.entryType === "ticket") {
    return { primary: "Entrada por ticket", detail: "" };
  }

  if (tournament.entryType === "invite") {
    return { primary: "Entrada por convite", detail: "" };
  }

  if (isNoPasswordRequired(tournament)) {
    return { primary: "Freeroll aberto", detail: "" };
  }

  if (startMs <= nowMs) {
    return {
      primary: "Senha não divulgada",
      detail: "",
    };
  }

  if (tournament.passwordStatus === "pending" && tournament.passwordAvailableAt) {
    const availableAt = new Date(tournament.passwordAvailableAt);
    if (availableAt.getTime() > nowMs) {
      return {
        primary: `Senha será divulgada às ${formatBrTime(availableAt)}`,
        detail: "",
      };
    }
  }

  return { primary: "Senha não divulgada", detail: "" };
}

export function isRegionRestricted(tournament: Pick<FreerollTournament, "room" | "name">): boolean {
  if (tournament.room === "GGPoker") {
    return /\bjapan\s+school\b/i.test(tournament.name ?? "");
  }
  return false;
}
