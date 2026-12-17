import type { FreerollTournament, PokerRoom } from "./types";
import {
  formatBrWeekday,
  formatBrDate,
  formatBrTime,
} from "./timezone";

export const ROOM_BANNERS: Partial<Record<PokerRoom, string>> = {
  GGPoker: "/rooms/banners/ggpoker.png",
  ACR: "/rooms/banners/acr.webp",
  WPT: "/rooms/banners/wpt.webp",
  PokerStars: "/rooms/banners/pokerstars.webp",
  "888poker": "/rooms/banners/888poker.webp",
  PartyPoker: "/rooms/banners/partypoker.webp",
  CoinPoker: "/rooms/banners/coinpoker.webp",
  KKPoker: "/rooms/banners/kkpoker.jpg",
  PokerKing: "/rooms/banners/pokerking.png",
  BetOnline: "/rooms/banners/betonline.png",
  ChampionPoker: "/rooms/banners/championpoker.png",
  RedStar: "/rooms/banners/redstar.png",
  Suprema: "/rooms/banners/suprema.png",
  JackPoker: "/rooms/banners/jackpoker.jpg",
  Ignition: "/rooms/banners/ignition.webp",
  YaPoker: "/rooms/banners/yapoker.webp",
};

export function getStartDisplay({ startAt, scheduleDate }: Pick<FreerollTournament, "startAt" | "scheduleDate">) {
  if (startAt) {
    const start = new Date(startAt);
    if (Number.isFinite(start.getTime())) {
      return {
        weekday: formatBrWeekday(start),
        date: formatBrDate(start),
        time: formatBrTime(start),
      };
    }
  }
  if (scheduleDate) {
    return {
      weekday: "",
      date: scheduleDate,
      time: null,
    };
  }
  return { weekday: "", date: "", time: null };
}
