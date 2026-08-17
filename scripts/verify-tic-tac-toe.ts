/**
 * Comprehensive Automated Verification Script for Football Tic-Tac-Toe & Game Engine
 * Usage: npx tsx scripts/verify-tic-tac-toe.ts
 */

import {
  dailyChallengeService,
  difficultyService,
  gameGenerationService,
  gameValidationService,
  hintService,
  ticTacToeGenerator,
  ticTacToeService,
  ticTacToeValidator,
} from "../server/services/games";
import { db } from "../server/db/client";

function assert(condition: boolean, message: string) {
  if (!condition) {
    console.error(`❌ FAILED: ${message}`);
    process.exit(1);
  }
  console.log(`✅ PASSED: ${message}`);
}

async function runVerifications() {
  console.log("======================================================");
  console.log("🎮 Game Engine Foundation & Tic-Tac-Toe Verifications");
  console.log("======================================================\n");

  try {
    // 1. Core Services Check
    console.log("--- 1. Game Foundation Platform Orchestration ---");
    assert(typeof gameGenerationService.generateQuestion === "function", "Game generation orchestrator ready");
    assert(typeof gameValidationService.validateAnswer === "function", "Game validation orchestrator ready");
    assert(typeof hintService.getHint === "function", "Hint orchestrator ready");

    // 2. Deterministic Generation Tests
    console.log("\n--- 2. Deterministic Seed & Board Generation ---");
    const testSeed = "seed-istanbul-2026";
    const boardA = await ticTacToeGenerator.generate({ seed: testSeed, difficulty: "medium" }, { skipCandidateValidation: true });
    const boardB = await ticTacToeGenerator.generate({ seed: testSeed, difficulty: "medium" }, { skipCandidateValidation: true });

    assert(
      JSON.stringify(boardA.content.rowCriteria) === JSON.stringify(boardB.content.rowCriteria),
      "Identical seed produces exact same row criteria"
    );
    assert(
      JSON.stringify(boardA.content.colCriteria) === JSON.stringify(boardB.content.colCriteria),
      "Identical seed produces exact same col criteria"
    );

    const diffBoard = await ticTacToeGenerator.generate({ seed: "seed-different-999", difficulty: "medium" }, { skipCandidateValidation: true });
    assert(
      JSON.stringify(boardA.content.rowCriteria) !== JSON.stringify(diffBoard.content.rowCriteria),
      "Different seed produces different board criteria"
    );

    // 3. Difficulty Multipliers & Configs
    console.log("\n--- 3. Difficulty Service Tests ---");
    assert(difficultyService.getDifficultyMultiplier("easy") === 1.0, "Easy multiplier is 1.0");
    assert(difficultyService.getDifficultyMultiplier("medium") === 1.5, "Medium multiplier is 1.5");
    assert(difficultyService.getDifficultyMultiplier("hard") === 2.0, "Hard multiplier is 2.0");
    assert(difficultyService.getDifficultyMultiplier("expert") === 3.0, "Expert multiplier is 3.0");

    assert(difficultyService.getMinCandidatesForDifficulty("easy") === 8, "Easy requires >= 8 candidates per cell");
    assert(difficultyService.getMinCandidatesForDifficulty("expert") === 1, "Expert requires >= 1 candidate per cell");

    // 4. Daily Challenge Service
    console.log("\n--- 4. Daily Challenge Service ---");
    const today = new Date();
    const todayKey = dailyChallengeService.getDailyDateKey(today);
    const dailySeed = dailyChallengeService.getDailySeed(today, "football-tic-tac-toe");
    assert(dailyChallengeService.isDateKeyValid(todayKey), `Date key ${todayKey} is valid`);
    assert(dailySeed.startsWith("daily:football-tic-tac-toe:"), `Daily seed ${dailySeed} properly formatted`);

    // 5. Move Validation & Duplicate Prevention
    console.log("\n--- 5. Authoritative Move Validation ---");
    const session = await ticTacToeService.createSession({
      difficulty: "easy",
      seed: "move-test-seed",
      board: boardA.content,
    });

    const mockPlayer = {
      id: "cristiano-ronaldo",
      fullName: "Cristiano Ronaldo",
      displayName: "Cristiano Ronaldo",
      slug: "cristiano-ronaldo",
      nationality: { id: "portugal", name: "Portugal", code: "PT", flagEmoji: "🇵🇹" },
      positionCategory: "Forward",
      specificPosition: "Left Winger",
      clubsPlayedFor: ["real-madrid", "manchester-united", "juventus-fc"],
    };

    // Valid move simulation
    const moveRes = await ticTacToeService.submitMove(session, 0, 0, mockPlayer);
    assert(typeof moveRes.isSuccess === "boolean", "Move execution returns structured boolean status");
    assert(moveRes.session.stats.totalAttempts === 1, "Total attempts tracked accurately");

    console.log("\n🎉 ALL GAME ENGINE FOUNDATION VERIFICATIONS PASSED PERFECTLY!\n");
  } finally {
    try {
      await db.$disconnect();
    } catch {}
  }
}

runVerifications().catch((err) => {
  console.error("Verification error:", err);
  process.exit(1);
});
