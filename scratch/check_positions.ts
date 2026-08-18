import { createReadStream } from "fs";
import { createGunzip } from "zlib";
import { parse } from "csv-parse";
import { join } from "path";
import { normalizePositionCategory, normalizeSpecificPosition } from "../features/football-data/infrastructure/adapters/transfermarkt/mapper";

async function run() {
  const dirPath = join(process.cwd(), "data/raw/2026.08.05-tm");
  const posCounts = new Map<string, number>();
  const subPosCounts = new Map<string, number>();
  const catCounts = new Map<string, number>();
  const specCounts = new Map<string, number>();

  const stream = createReadStream(join(dirPath, "players.csv.gz")).pipe(createGunzip()).pipe(parse({ columns: true }));
  for await (const row of stream) {
    const pos = row.position || "MISSING";
    const subPos = row.sub_position || "MISSING";
    posCounts.set(pos, (posCounts.get(pos) || 0) + 1);
    subPosCounts.set(subPos, (subPosCounts.get(subPos) || 0) + 1);

    const cat = normalizePositionCategory(row.position || "Midfield");
    const spec = normalizeSpecificPosition(row.position || "Midfield", row.sub_position);
    catCounts.set(cat, (catCounts.get(cat) || 0) + 1);
    specCounts.set(spec, (specCounts.get(spec) || 0) + 1);
  }

  console.log("Raw position values:", Object.fromEntries(posCounts));
  console.log("Raw sub_position values:", Object.fromEntries(subPosCounts));
  console.log("Normalized category counts:", Object.fromEntries(catCounts));
  console.log("Normalized specific counts:", Object.fromEntries(specCounts));
}

run();
