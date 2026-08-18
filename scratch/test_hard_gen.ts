import "dotenv/config";
import { ticTacToeGenerator } from "../server/services/games";

async function run() {
  console.log("Testing generation of hard board...");
  const t0 = Date.now();
  const res = await ticTacToeGenerator.generate({
    seed: "custom-test-seed-42",
    difficulty: "hard",
  });
  console.log(`Generated in ${Date.now() - t0}ms:`, res.content.title);
  process.exit(0);
}

run();
