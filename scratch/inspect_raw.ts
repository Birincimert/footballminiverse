import { createReadStream } from "fs";
import { createGunzip } from "zlib";
import { parse } from "csv-parse";
import { join } from "path";

async function inspect(fileName: string) {
  const filePath = join(process.cwd(), "data/raw/2026.08.05-tm", fileName);
  const stream = createReadStream(filePath).pipe(createGunzip()).pipe(parse({ columns: true, relax_quotes: true }));
  let count = 0;
  console.log(`\n=== Inspection: ${fileName} ===`);
  for await (const row of stream) {
    if (count === 0) {
      console.log("Columns:", Object.keys(row));
    }
    if (count < 3) {
      console.log(`Row ${count}:`, row);
    }
    count++;
  }
  console.log(`Total rows in ${fileName}: ${count}`);
}

async function run() {
  await inspect("countries.csv.gz");
  await inspect("competitions.csv.gz");
  await inspect("clubs.csv.gz");
  await inspect("players.csv.gz");
}

run();
