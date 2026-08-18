import { createReadStream } from "fs";
import { createGunzip } from "zlib";
import { parse } from "csv-parse";
import { join } from "path";

async function run() {
  const dirPath = join(process.cwd(), "data/raw/2026.08.05-tm");

  // Read countries
  const countriesMap = new Map<string, { id: string; name: string; code: string; confederation: string }>();
  const stream1 = createReadStream(join(dirPath, "countries.csv.gz")).pipe(createGunzip()).pipe(parse({ columns: true }));
  for await (const row of stream1) {
    const id = row.country_id?.trim();
    const name = row.country_name?.trim();
    const code = row.country_code?.trim();
    const confederation = row.confederation?.trim();
    if (name) {
      countriesMap.set(name.toLowerCase(), { id, name, code, confederation });
    }
  }
  console.log(`Loaded ${countriesMap.size} country names from countries.csv.gz`);

  // Read players
  const playerCitizenships = new Set<string>();
  const unmatched = new Set<string>();
  const stream2 = createReadStream(join(dirPath, "players.csv.gz")).pipe(createGunzip()).pipe(parse({ columns: true }));
  let totalPlayers = 0;
  let matchedPlayers = 0;
  for await (const row of stream2) {
    totalPlayers++;
    const cit = row.country_of_citizenship?.trim();
    if (cit) {
      playerCitizenships.add(cit);
      if (countriesMap.has(cit.toLowerCase())) {
        matchedPlayers++;
      } else {
        unmatched.add(cit);
      }
    }
  }

  console.log(`Total players: ${totalPlayers}, Matched by citizenship name: ${matchedPlayers}`);
  console.log(`Distinct citizenship names: ${playerCitizenships.size}, Unmatched names: ${unmatched.size}`);
  console.log("Unmatched sample:", Array.from(unmatched).slice(0, 30));
}

run();
