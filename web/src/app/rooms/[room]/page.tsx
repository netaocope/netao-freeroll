import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { POKER_ROOMS, type PokerRoom } from "@/lib/types";
import { SITE_URL, BRAND_NAME } from "@/lib/site";
import { parseTournamentList } from "@/lib/tournament-cache";
import RoomClient from "./RoomClient";
import { readFileSync } from "node:fs";
import path from "node:path";

// PPPoker remains parseable for historical rows but stays out of the public
// room directory, so its page is crawlable yet not indexed.
const INDEXABLE_ROOMS = new Set<string>(POKER_ROOMS);
const ALL_ROOMS = new Set<string>([...POKER_ROOMS, "PPPoker"]);

const ROOM_LABELS: Record<PokerRoom, string> = {
  GGPoker: "GGPoker",
  ACR: "ACR",
  WPT: "WPT Global",
  PokerStars: "PokerStars",
  "888poker": "888poker",
  PartyPoker: "PartyPoker",
  CoinPoker: "CoinPoker",
  RedStar: "RedStar",
  Suprema: "Suprema",
  "7K Poker": "7K Poker",
  ChampionPoker: "ChampionPoker",
  KKPoker: "KKPoker",
  PokerKing: "PokerKing",
  Ignition: "Ignition",
  YaPoker: "YaPoker",
  BetOnline: "BetOnline",
  TigerGaming: "Tiger Poker",
  JackPoker: "JackPoker",
  PPPoker: "PPPoker",
};

function isValidRoom(room: string): room is PokerRoom {
  return ALL_ROOMS.has(room);
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ room: string }>;
}): Promise<Metadata> {
  const { room } = await params;
  if (!isValidRoom(room)) return {};

  const label = ROOM_LABELS[room];
  const title = `Senhas e Horários de Freerolls ${label} | Senha Freeroll`;
  const description = `Confira senhas e horários dos freerolls de ${label}: torneios gratuitos com premiação real, agenda diária e status da senha em tempo real.`;
  const canonical = `${SITE_URL}/rooms/${encodeURIComponent(room)}`;

  return {
    title,
    description,
    alternates: { canonical },
    robots: INDEXABLE_ROOMS.has(room)
      ? { index: true, follow: true }
      : { index: false, follow: true },
    openGraph: {
      type: "website",
      locale: "pt_BR",
      siteName: BRAND_NAME,
      title,
      description,
      url: canonical,
    },
    twitter: {
      card: "summary",
      title,
      description,
    },
  };
}

async function fetchRoomTournaments(room: PokerRoom) {
  try {
    const json = readFileSync(
      path.join(process.cwd(), "public", "tournaments.json"),
      "utf-8",
    );
    const data = JSON.parse(json) as { tournaments?: unknown };
    const tournaments = parseTournamentList(data.tournaments) ?? [];
    return {
      tournaments: tournaments.filter((tournament) => tournament.room === room),
      loaded: true,
    };
  } catch (error) {
    console.error("Error fetching room tournaments:", error);
    return { tournaments: [], loaded: false };
  }

}

export function generateStaticParams() {
  return POKER_ROOMS.map((room) => ({ room }));
}

export default async function RoomPage({
  params,
}: {
  params: Promise<{ room: string }>;
}) {
  const { room } = await params;
  if (!isValidRoom(room)) {
    notFound();
  }

  const { tournaments, loaded } = await fetchRoomTournaments(room);

  const label = ROOM_LABELS[room];
  const canonical = `${SITE_URL}/rooms/${encodeURIComponent(room)}`;
  const now = new Date().toISOString();

  const tournamentsWithStart = tournaments.filter(t => t.startAt);
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: `Freerolls ${label}`,
    description: `Lista de torneios freeroll de ${label} com senhas e horários`,
    url: canonical,
    numberOfItems: tournamentsWithStart.length,
    itemListElement: tournamentsWithStart.slice(0, 50).map((t, i) => ({
      "@type": "ListItem",
      position: i + 1,
      item: {
        "@type": "SportsEvent",
        name: t.name,
        startDate: t.startAt,
        eventStatus: "https://schema.org/EventScheduled",
        eventAttendanceMode: "https://schema.org/OnlineEventAttendanceMode",
        location: { "@type": "VirtualLocation", url: canonical },
        organizer: { "@type": "Organization", name: t.room },
        offers: { "@type": "Offer", price: 0, priceCurrency: "USD", availability: "https://schema.org/InStock" },
        description: t.guaranteedUsd !== null ? `Premiação garantida: US$ ${t.guaranteedUsd.toLocaleString("pt-BR")}` : "Premiação não divulgada",
      },
    })),
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <RoomClient
        room={room}
        initialTournaments={tournaments}
        initialLoaded={loaded}
      />
    </>
  );
}
