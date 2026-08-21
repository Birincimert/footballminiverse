import { db } from "../server/db/client";
import { Prisma } from "@prisma/client";
import {
  TIER_1_CLUBS,
  TIER_2_CLUBS,
  TIER_1_NATIONS,
  TIER_2_NATIONS,
  DOMESTIC_LEAGUE_CRITERIA,
  CONTINENTAL_COMPETITION_CRITERIA,
  isObviousClubLeaguePair,
} from "../features/games/football-tic-tac-toe/domain/criteria-pools";
import { PlayerRelationshipRepository } from "../features/football-data/infrastructure/persistence/player-relationship-repository";
import type { CellCriterion } from "../features/games/football-tic-tac-toe/domain/types";

function calculatePercentiles(numbers: number[]): {
  count: number;
  min: number;
  p10: number;
  p20: number;
  p25: number;
  p33: number;
  p40: number;
  p50: number;
  p60: number;
  p70: number;
  p75: number;
  p80: number;
  p90: number;
  max: number;
  avg: number;
} {
  if (numbers.length === 0) {
    return { count: 0, min: 0, p10: 0, p20: 0, p25: 0, p33: 0, p40: 0, p50: 0, p60: 0, p70: 0, p75: 0, p80: 0, p90: 0, max: 0, avg: 0 };
  }
  const sorted = [...numbers].sort((a, b) => a - b);
  const getP = (p: number) => sorted[Math.floor((p / 100) * (sorted.length - 1))];
  const sum = sorted.reduce((a, b) => a + b, 0);
  return {
    count: sorted.length,
    min: sorted[0],
    p10: getP(10),
    p20: getP(20),
    p25: getP(25),
    p33: getP(33),
    p40: getP(40),
    p50: getP(50),
    p60: getP(60),
    p70: getP(70),
    p75: getP(75),
    p80: getP(80),
    p90: getP(90),
    max: sorted[sorted.length - 1],
    avg: Math.round((sum / sorted.length) * 10) / 10,
  };
}

async function main() {
  console.log("=== CANDIDATE COUNT DISTRIBUTION ANALYSIS ===");
  const playerRelRepo = new PlayerRelationshipRepository(db);

  const allClubs = [...TIER_1_CLUBS, ...TIER_2_CLUBS];
  const allNations = [...TIER_1_NATIONS, ...TIER_2_NATIONS];
  const allComps = [...DOMESTIC_LEAGUE_CRITERIA, ...CONTINENTAL_COMPETITION_CRITERIA];

  const clubXNationCounts: number[] = [];
  const clubXCompCounts: number[] = [];
  const nationXCompCounts: number[] = [];
  const compXCompCounts: number[] = [];
  const clubXClubCounts: number[] = [];
  const allValidPairsCounts: number[] = [];

  // Helper to count candidates
  async function countPair(c1: CellCriterion, c2: CellCriterion): Promise<number> {
    if (c1.type === "CLUB" && c2.type === "CLUB") {
      const res = await playerRelRepo.getPlayersPlayedForBothClubs(c1.value, c2.value, 100);
      return res.length;
    }
    if (c1.type === "CLUB" && c2.type === "NATIONALITY") {
      const res = await playerRelRepo.getEligiblePlayers({ clubIds: [c1.value], nationalityIds: [c2.value] }, 100);
      return res.length;
    }
    if (c2.type === "CLUB" && c1.type === "NATIONALITY") {
      const res = await playerRelRepo.getEligiblePlayers({ clubIds: [c2.value], nationalityIds: [c1.value] }, 100);
      return res.length;
    }
    if (c1.type === "CLUB" && c2.type === "COMPETITION") {
      const res = await playerRelRepo.getPlayersByClubAndCompetition(c1.value, c2.value, 100);
      return res.length;
    }
    if (c2.type === "CLUB" && c1.type === "COMPETITION") {
      const res = await playerRelRepo.getPlayersByClubAndCompetition(c2.value, c1.value, 100);
      return res.length;
    }
    if (c1.type === "NATIONALITY" && c2.type === "COMPETITION") {
      const res = await playerRelRepo.getPlayersByNationalityAndCompetition(c1.value, c2.value, 100);
      return res.length;
    }
    if (c2.type === "NATIONALITY" && c1.type === "COMPETITION") {
      const res = await playerRelRepo.getPlayersByNationalityAndCompetition(c2.value, c1.value, 100);
      return res.length;
    }
    if (c1.type === "COMPETITION" && c2.type === "COMPETITION") {
      const res = await playerRelRepo.getPlayersByBothCompetitions(c1.value, c2.value, 100);
      return res.length;
    }
    return 0;
  }

  console.log("Analyzing Club x Nation pairs...");
  for (const club of allClubs) {
    for (const nat of allNations) {
      const count = await countPair(club, nat);
      clubXNationCounts.push(count);
      allValidPairsCounts.push(count);
    }
  }

  console.log("Analyzing Club x Competition pairs...");
  for (const club of allClubs) {
    for (const comp of allComps) {
      if (isObviousClubLeaguePair(club, comp)) continue;
      const count = await countPair(club, comp);
      clubXCompCounts.push(count);
      allValidPairsCounts.push(count);
    }
  }

  console.log("Analyzing Nation x Competition pairs...");
  for (const nat of allNations) {
    for (const comp of allComps) {
      const count = await countPair(nat, comp);
      nationXCompCounts.push(count);
      allValidPairsCounts.push(count);
    }
  }

  console.log("Analyzing Competition x Competition pairs...");
  for (let i = 0; i < allComps.length; i++) {
    for (let j = i + 1; j < allComps.length; j++) {
      const count = await countPair(allComps[i], allComps[j]);
      compXCompCounts.push(count);
      allValidPairsCounts.push(count);
    }
  }

  console.log("Analyzing Club x Club sample pairs...");
  for (let i = 0; i < allClubs.length; i++) {
    for (let j = i + 1; j < allClubs.length; j++) {
      const count = await countPair(allClubs[i], allClubs[j]);
      clubXClubCounts.push(count);
      allValidPairsCounts.push(count);
    }
  }

  console.log("\n================ DISTRIBUTION SUMMARY ================");
  console.log("Club x Nation Distribution (sample of", clubXNationCounts.length, "):");
  console.table(calculatePercentiles(clubXNationCounts));

  console.log("\nClub x Competition Distribution (sample of", clubXCompCounts.length, "):");
  console.table(calculatePercentiles(clubXCompCounts));

  console.log("\nNation x Competition Distribution (sample of", nationXCompCounts.length, "):");
  console.table(calculatePercentiles(nationXCompCounts));

  console.log("\nCompetition x Competition Distribution (sample of", compXCompCounts.length, "):");
  console.table(calculatePercentiles(compXCompCounts));

  console.log("\nClub x Club Distribution (sample of", clubXClubCounts.length, "):");
  console.table(calculatePercentiles(clubXClubCounts));

  console.log("\nOVERALL All Valid Pairs Distribution (total", allValidPairsCounts.length, "pairs):");
  console.table(calculatePercentiles(allValidPairsCounts));

  // Let's inspect bucket distributions: count = 0, 1-2, 3-5, 6-10, 11-20, 20+
  const buckets = {
    "0 (Unsolvable)": allValidPairsCounts.filter((c) => c === 0).length,
    "1 - 2 (Very low / Expert)": allValidPairsCounts.filter((c) => c >= 1 && c <= 2).length,
    "3 - 5 (Low / Hard)": allValidPairsCounts.filter((c) => c >= 3 && c <= 5).length,
    "6 - 10 (Medium)": allValidPairsCounts.filter((c) => c >= 6 && c <= 10).length,
    "11 - 20 (High / Easy)": allValidPairsCounts.filter((c) => c >= 11 && c <= 20).length,
    "21+ (Very High / Easy)": allValidPairsCounts.filter((c) => c > 20).length,
  };
  console.log("\nCandidate Count Buckets:");
  console.table(buckets);

  await db.$disconnect();
}

main().catch(console.error);
