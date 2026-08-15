/**
 * Comprehensive Automated Verification Script for Football Tic-Tac-Toe
 * Validates Accuracy Semantics, Name-Search Normalization & Ranking,
 * Criteria Eligibility, and Game Session Engine.
 */

import {
  checkPlayerSatisfiesCriterion,
  calculateGameStats,
} from "../features/games/football-tic-tac-toe/domain/rules";
import {
  createInitialSession,
  submitPlayerMove,
  restartSession,
} from "../features/games/football-tic-tac-toe/application/tic-tac-toe-service";
import {
  playerRepository,
  normalizeSearchText,
} from "../features/games/football-tic-tac-toe/infrastructure/player-repository";
import { FOOTBALL_PLAYERS_DATASET } from "../features/games/football-tic-tac-toe/infrastructure/dataset";
import type { Criterion } from "../features/games/football-tic-tac-toe/domain/types";

function assert(condition: boolean, message: string) {
  if (!condition) {
    console.error(`❌ FAILED: ${message}`);
    process.exit(1);
  }
  console.log(`✅ PASSED: ${message}`);
}

async function runVerifications() {
  console.log("=== RUNNING TIC-TAC-TOE POLISH PASS VERIFICATIONS ===\n");

  // ==========================================
  // 1. ACCURACY & STATS SEMANTICS TESTS
  // ==========================================
  console.log("--- 1. Accuracy Semantics Tests ---");

  // Initial state has 0 attempts and null accuracy
  const initialSession = createInitialSession(0);
  assert(initialSession.stats.totalAttempts === 0, "Initial session has 0 total attempts");
  assert(initialSession.stats.accuracy === null, "Initial session accuracy is neutral (null)");

  // 0 attempts calculation produces null
  const statsZero = calculateGameStats(0, 0, 0);
  assert(statsZero.accuracy === null, "calculateGameStats(0, 0, 0) produces null accuracy");

  // 1 correct / 1 total attempt = 100%
  const stats1Correct = calculateGameStats(1, 0, 0);
  assert(stats1Correct.accuracy === 100, "1 correct / 1 attempt produces 100% accuracy");
  assert(stats1Correct.totalAttempts === 1, "Total attempts is 1");

  // 0 correct / 1 incorrect attempt = 0%
  const stats1Incorrect = calculateGameStats(0, 1, 0);
  assert(stats1Incorrect.accuracy === 0, "0 correct / 1 incorrect attempt produces 0% accuracy");
  assert(stats1Incorrect.totalAttempts === 1, "Total attempts is 1");

  // 2 correct / 3 total attempts = 67%
  const stats2of3 = calculateGameStats(2, 1, 0);
  assert(stats2of3.accuracy === 67, "2 correct / 3 attempts produces 67% accuracy (Math.round(2/3*100))");

  // 3 correct / 5 total attempts = 60%
  const stats3of5 = calculateGameStats(3, 2, 0);
  assert(stats3of5.accuracy === 60, "3 correct / 5 attempts produces 60% accuracy");

  // Reset returns accuracy to neutral (null)
  const resetSession = restartSession(0);
  assert(resetSession.stats.totalAttempts === 0, "Reset session has 0 attempts");
  assert(resetSession.stats.accuracy === null, "Reset session accuracy returns to null");

  // ==========================================
  // 2. TEXT NORMALIZATION TESTS
  // ==========================================
  console.log("\n--- 2. Normalization Tests ---");
  assert(normalizeSearchText("Mbappé") === "mbappe", "Mbappé normalizes to mbappe");
  assert(normalizeSearchText("Raphaël") === "raphael", "Raphaël normalizes to raphael");
  assert(normalizeSearchText("Özil") === "ozil", "Özil normalizes to ozil");
  assert(normalizeSearchText("Çalhanoğlu") === "calhanoglu", "Çalhanoğlu normalizes to calhanoglu");
  assert(normalizeSearchText("  GÜLER  ") === "guler", "GÜLER normalizes to guler with whitespace trimmed");

  // ==========================================
  // 3. STRICT PLAYER NAME SEARCH TESTS
  // ==========================================
  console.log("\n--- 3. Strict Player Name Search Tests ---");

  // "ran" should ONLY match players with "ran" in their name (e.g. Raphaël Varane), NOT all French players!
  const ranResults = await playerRepository.searchPlayers("ran", 20);
  assert(ranResults.length > 0, "Search 'ran' returns matching player(s)");
  const allContainRan = ranResults.every((p) => {
    const normName = normalizeSearchText(`${p.displayName} ${p.fullName} ${p.knownAs || ""}`);
    return normName.includes("ran");
  });
  assert(allContainRan, "All results for 'ran' strictly contain 'ran' in their name");

  // Check that other French players without 'ran' in their name (e.g., Zidane, Henry) are NOT returned
  const zidaneInRan = ranResults.some((p) => p.id === "zinedine-zidane");
  const henryInRan = ranResults.some((p) => p.id === "thierry-henry");
  assert(!zidaneInRan && !henryInRan, "French players without 'ran' in name are NOT returned by 'ran' query");

  // "mbappe" matches "Kylian Mbappé"
  const mbappeResults = await playerRepository.searchPlayers("mbappe");
  assert(mbappeResults.some((p) => p.id === "kylian-mbappe"), "'mbappe' matches Kylian Mbappé");

  // Uppercase vs lowercase returns identical results
  const mbappeUpper = await playerRepository.searchPlayers("MBAPPE");
  assert(mbappeUpper.length === mbappeResults.length, "Uppercase query produces identical result count");

  // "var" matches Raphaël Varane
  const varResults = await playerRepository.searchPlayers("var");
  assert(varResults.some((p) => p.id === "raphael-varane"), "'var' matches Raphaël Varane");

  // "ronaldo" matches Cristiano Ronaldo and Ronaldo Nazario
  const ronaldoResults = await playerRepository.searchPlayers("ronaldo");
  assert(ronaldoResults.some((p) => p.id === "cristiano-ronaldo"), "'ronaldo' matches Cristiano Ronaldo");
  assert(ronaldoResults.some((p) => p.id === "ronaldo-nazario"), "'ronaldo' matches Ronaldo Nazário");

  // Unmatched query produces empty array
  const emptyResults = await playerRepository.searchPlayers("xyzabc12345");
  assert(emptyResults.length === 0, "Unmatched query produces empty array");

  // ==========================================
  // 4. CRITERIA ELIGIBILITY FILTER TESTS
  // ==========================================
  console.log("\n--- 4. Criteria Eligibility Tests ---");
  const realMadridCriterion: Criterion = {
    id: "rc-real-madrid",
    type: "CLUB",
    label: "Real Madrid",
    value: "real-madrid",
  };
  const brazilCriterion: Criterion = {
    id: "cc-brazil",
    type: "NATIONALITY",
    label: "Brazil",
    value: "brazil",
  };

  // Empty query candidate retrieval for Real Madrid x Brazil
  const rmBrazilEligible = await playerRepository.getEligiblePlayers(realMadridCriterion, brazilCriterion, 10);
  assert(rmBrazilEligible.length > 0, "Eligible players returned for Real Madrid x Brazil");
  const allMatchCriteria = rmBrazilEligible.every(
    (p) =>
      checkPlayerSatisfiesCriterion(p, realMadridCriterion) &&
      checkPlayerSatisfiesCriterion(p, brazilCriterion)
  );
  assert(allMatchCriteria, "All returned empty-query candidates satisfy both Real Madrid AND Brazil");

  // ==========================================
  // 5. GAME ENGINE DOMAIN VALIDATION TESTS
  // ==========================================
  console.log("\n--- 5. Domain Move Validation Tests ---");
  const cr7 = FOOTBALL_PLAYERS_DATASET.find((p) => p.id === "cristiano-ronaldo")!;
  const vini = FOOTBALL_PLAYERS_DATASET.find((p) => p.id === "vinicius-jr")!;

  // Try invalid move on (0,0) (Real Madrid x Brazil) with Cristiano Ronaldo (POR)
  const invalidMove = submitPlayerMove(initialSession, 0, 0, cr7);
  assert(invalidMove.isSuccess === false, "CR7 rejected for Real Madrid x Brazil");
  assert(invalidMove.session.stats.incorrectMoves === 1, "Incorrect moves is 1");
  assert(invalidMove.session.stats.accuracy === 0, "Accuracy is 0% after 1 incorrect move");

  // Valid move with Vinicius Jr
  const validMove = submitPlayerMove(invalidMove.session, 0, 0, vini);
  assert(validMove.isSuccess === true, "Vinicius Jr accepted for Real Madrid x Brazil");
  assert(validMove.session.stats.correctMoves === 1, "Correct moves is 1");
  assert(validMove.session.stats.accuracy === 50, "Accuracy is 50% after 1 correct + 1 incorrect attempt");

  // Duplicate placement rejected
  const duplicateMove = submitPlayerMove(validMove.session, 1, 0, vini);
  assert(duplicateMove.isSuccess === false, "Duplicate Vinicius Jr placement rejected");

  console.log("\n🎉 ALL 20 POLISH PASS VERIFICATIONS PASSED PERFECTLY!");
}

runVerifications().catch((err) => {
  console.error("Verification error:", err);
  process.exit(1);
});
