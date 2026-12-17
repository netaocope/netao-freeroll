import { writeFileSync } from "node:fs";
import path from "node:path";
import { collectTournaments } from "../src/lib/scraper";
import { toTournament } from "../src/lib/types";

async function main() {
  const now = new Date();
  const result = await collectTournaments(now);
  const tournaments = result.tournaments.map(toTournament);
  const output = {
    tournaments,
    updatedAt: now.toISOString(),
    persistenceEnabled: true,
  };

  writeFileSync(
    path.join(process.cwd(), "public", "tournaments.json"),
    `${JSON.stringify(output, null, 2)}\n`,
  );

  console.log(
    JSON.stringify({
      event: "static-tournament-data-written",
      tournaments: tournaments.length,
      outcomes: result.outcomes.length,
    }),
  );
}

main().catch((error) => {
  console.error("Failed to collect static tournament data:", error);
  process.exitCode = 1;
});
