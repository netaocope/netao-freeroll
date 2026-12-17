import { parseTournamentList } from "@/lib/tournament-cache";
import { TournamentsClient } from "./TournamentsClient";
import { SITE_URL, BRAND_NAME } from "@/lib/site";
import { readFileSync } from "node:fs";
import path from "node:path";

function readTournaments() {
  try {
    const json = readFileSync(
      path.join(process.cwd(), "public", "tournaments.json"),
      "utf-8",
    );
    const data = JSON.parse(json) as {
      tournaments?: unknown;
      persistenceEnabled?: boolean;
    };
    const tournaments = parseTournamentList(data.tournaments) ?? [];
    return { tournaments, persistenceEnabled: data.persistenceEnabled ?? true };
  } catch (error) {
    console.error("Error reading static tournaments:", error);
    return { tournaments: [], persistenceEnabled: false };
  }
}

export default function Home() {
  const { tournaments, persistenceEnabled } = readTournaments();

  const tournamentsWithStart = tournaments.filter(t => t.startAt);
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: `Agenda de Freerolls de Poker - ${BRAND_NAME}`,
    description: "Senhas e horários de freerolls de GGPoker, ACR, WPT, PokerStars, 888poker, PartyPoker e mais",
    url: SITE_URL,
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
        location: { "@type": "VirtualLocation", url: SITE_URL },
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
      <TournamentsClient initialTournaments={tournaments} initialPersistenceEnabled={persistenceEnabled} />
    </>
  );
}