import { createReadStream } from "fs";
import { resolve, join } from "path";
import { createGunzip } from "zlib";
import { parse } from "csv-parse";

const dataDir = resolve(process.cwd(), "data/raw/2026.08.05-tm");

async function checkFile(fileName: string, checkFn: (r: Record<string, string>) => boolean) {
  return new Promise<void>((res, rej) => {
    const filePath = join(dataDir, fileName);
    const parser = parse({ columns: true, skip_empty_lines: true, trim: true, relax_column_count: true, relax_quotes: true });
    const stream = createReadStream(filePath).pipe(createGunzip()).pipe(parser);
    const matches: any[] = [];
    stream.on("data", (row: Record<string, string>) => {
      if (checkFn(row)) {
        matches.push(row);
      }
    });
    stream.on("end", () => {
      console.log(`\nFile: ${fileName} -> Found ${matches.length} matches:`);
      if (matches.length > 0) {
        console.log(matches.slice(0, 5));
      }
      res();
    });
    stream.on("error", rej);
  });
}

async function main() {
  console.log("Searching raw CSVs for player 4673 (Wesley Sneijder)...");
  await checkFile("players.csv.gz", r => r.player_id === "4673" || r.name?.toLowerCase().includes("sneijder"));
  await checkFile("transfers.csv.gz", r => r.player_id === "4673");
  await checkFile("appearances.csv.gz", r => r.player_id === "4673");
  await checkFile("game_events.csv.gz", r => r.player_id === "4673");
  await checkFile("game_lineups.csv.gz", r => r.player_id === "4673");
}

main().catch(console.error);
