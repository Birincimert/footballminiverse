import { createReadStream } from "fs";
import { createGunzip } from "zlib";
import { parse } from "csv-parse";
import { join } from "path";

async function run() {
  const dirPath = join(process.cwd(), "data/raw/2026.08.05-tm");
  const allCountryNames = new Set<string>();

  // 1. countries.csv.gz
  const stream1 = createReadStream(join(dirPath, "countries.csv.gz")).pipe(createGunzip()).pipe(parse({ columns: true }));
  for await (const row of stream1) {
    if (row.country_name) allCountryNames.add(row.country_name.trim());
  }

  // 2. competitions.csv.gz
  const stream2 = createReadStream(join(dirPath, "competitions.csv.gz")).pipe(createGunzip()).pipe(parse({ columns: true }));
  for await (const row of stream2) {
    if (row.country_name) allCountryNames.add(row.country_name.trim());
  }

  // 3. players.csv.gz
  const stream3 = createReadStream(join(dirPath, "players.csv.gz")).pipe(createGunzip()).pipe(parse({ columns: true }));
  for await (const row of stream3) {
    if (row.country_of_citizenship) allCountryNames.add(row.country_of_citizenship.trim());
    if (row.country_of_birth) allCountryNames.add(row.country_of_birth.trim());
  }

  console.log(`Total unique country names across all files: ${allCountryNames.size}`);
  console.log(Array.from(allCountryNames).sort());
}

run();
