import "dotenv/config";
import { footballPlayerSearchService } from "../server/services/football-data";
import { db } from "../server/db/client";

async function run() {
  console.log("Testing search query latency after database repair...");
  const queries = ["artem do", "messi", "ronaldo", "mbappe", "arda guler", "dovbyk", "icardi", "muslera"];
  for (const q of queries) {
    const t0 = Date.now();
    try {
      const res = await footballPlayerSearchService.searchDto(q, { limit: 15 });
      const elapsed = Date.now() - t0;
      console.log(`Query "${q}" returned ${res.length} results in ${elapsed}ms.`);
      if (res.length > 0) {
        console.log(`  -> First: ${res[0].displayName} (${res[0].nationality?.flagEmoji} ${res[0].nationality?.name}) | ${res[0].specificPosition}`);
      }
    } catch (err) {
      console.error(`Query "${q}" failed in ${Date.now() - t0}ms:`, err);
    }
  }
  await db.$disconnect();
}

run();
