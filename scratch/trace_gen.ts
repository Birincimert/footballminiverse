import "dotenv/config";
import { ticTacToeGenerator } from "../server/services/games";

async function run() {
  console.log("Tracing custom-test-seed-42 generation...");
  const t0 = Date.now();
  const q = await ticTacToeGenerator.generate({
    seed: "custom-test-seed-42",
    difficulty: "hard",
  });
  console.log(`Generated in ${Date.now() - t0}ms:`, q.content.title);
  process.exit(0);
}

run();
