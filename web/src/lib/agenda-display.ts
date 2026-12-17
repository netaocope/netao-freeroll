import type { FreerollTournament, PokerRoom } from "./types";
import { BASE_PATH } from "./site";
import {
  formatBrWeekday,
  formatBrDate,
  formatBrTime,
} from "./timezone";

export const ROOM_BANNERS: Partial<Record<PokerRoom, string>> = {
  GGPoker: `${BASE_PATH}/rooms/banners/ggpoker.png`,
  ACR: `${BASE_PATH}/rooms/banners/acr.webp`,
  WPT: `${BASE_PATH}/rooms/banners/wpt.webp`,
  PokerStars: `${BASE_PATH}/rooms/banners/pokerstars.webp`,
  "888poker": `${BASE_PATH}/rooms/banners/888poker.webp`,
  PartyPoker: `${BASE_PATH}/rooms/banners/partypoker.webp`,
  CoinPoker: `${BASE_PATH}/rooms/banners/coinpoker.webp`,
  KKPoker: `${BASE_PATH}/rooms/banners/kkpoker.jpg`,
  PokerKing: `${BASE_PATH}/rooms/banners/pokerking.png`,
  BetOnline: `${BASE_PATH}/rooms/banners/betonline.png`,
  ChampionPoker: `${BASE_PATH}/rooms/banners/championpoker.png`,
  RedStar: `${BASE_PATH}/rooms/banners/redstar.png`,
  Suprema: `${BASE_PATH}/rooms/banners/suprema.png`,
  JackPoker: `${BASE_PATH}/rooms/banners/jackpoker.jpg`,
  Ignition: `${BASE_PATH}/rooms/banners/ignition.webp`,
  YaPoker: `${BASE_PATH}/rooms/banners/yapoker.webp`,
  PPPoker: `${BASE_PATH}/rooms/banners/pppoker.svg`,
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
