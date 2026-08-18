import "dotenv/config";
import { footballPlayerSearchService } from "../server/services/football-data";
import { db } from "../server/db/client";

async function run() {
  console.log("Testing cached query latency...");
  const queries = ["artem do", "artem do", "messi", "messi", "arda guler", "arda guler"];
  for (const q of queries) {
    const t0 = Date.now();
    const res = await footballPlayerSearchService.searchDto(q, { limit: 15 });
    const elapsed = Date.now() - t0;
    console.log(`Query "${q}" took ${elapsed}ms (results: ${res.length}, first: ${res[0]?.displayName} - ${res[0]?.nationality?.flagEmoji} ${res[0]?.nationality?.name})`);
  }
  await db.$disconnect();
}

run();
