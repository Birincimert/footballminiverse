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
  console.log("=== FAST BATCH CANDIDATE COUNT DISTRIBUTION ANALYSIS ===");
  const startTime = performance.now();

  const allClubs = [...TIER_1_CLUBS, ...TIER_2_CLUBS];
  const allNations = [...TIER_1_NATIONS, ...TIER_2_NATIONS];
  const allComps = [...DOMESTIC_LEAGUE_CRITERIA, ...CONTINENTAL_COMPETITION_CRITERIA];

  const clubIds = allClubs.map((c) => c.value);
  const nationNames = allNations.map((n) => n.value);

  // 1. Batch Club x Club
  const clubXClubRaw = await db.$queryRaw<Array<{ club1: string; club2: string; cnt: bigint }>>(
    Prisma.sql`
      SELECT pc1."clubId" as club1, pc2."clubId" as club2, COUNT(DISTINCT pc1."playerId") as cnt
      FROM player_clubs pc1
      JOIN player_clubs pc2 ON pc1."playerId" = pc2."playerId" AND pc1."clubId" < pc2."clubId"
      WHERE pc1."clubId" = ANY(${clubIds}::text[]) AND pc2."clubId" = ANY(${clubIds}::text[])
      GROUP BY pc1."clubId", pc2."clubId"
    `
  );
  const clubXClubMap = new Map<string, number>();
  for (const r of clubXClubRaw) {
    clubXClubMap.set(`${r.club1}__${r.club2}`, Number(r.cnt));
    clubXClubMap.set(`${r.club2}__${r.club1}`, Number(r.cnt));
  }
  const clubXClubCounts: number[] = [];
  for (let i = 0; i < allClubs.length; i++) {
    for (let j = i + 1; j < allClubs.length; j++) {
      const c1 = allClubs[i].value;
      const c2 = allClubs[j].value;
      const count = clubXClubMap.get(`${c1}__${c2}`) || 0;
      clubXClubCounts.push(count);
    }
  }

  // 2. Batch Club x Nation
  const clubXNationRaw = await db.$queryRaw<Array<{ clubId: string; nationName: string; cnt: bigint }>>(
    Prisma.sql`
      SELECT pc."clubId", c.name as "nationName", COUNT(DISTINCT p.id) as cnt
      FROM player_clubs pc
      JOIN players p ON pc."playerId" = p.id
      JOIN countries c ON p."nationalityId" = c.id
      WHERE pc."clubId" = ANY(${clubIds}::text[]) AND c.name = ANY(${nationNames}::text[])
      GROUP BY pc."clubId", c.name
    `
  );
  const clubXNationMap = new Map<string, number>();
  for (const r of clubXNationRaw) {
    clubXNationMap.set(`${r.clubId}__${r.nationName}`, Number(r.cnt));
  }
  const clubXNationCounts: number[] = [];
  for (const club of allClubs) {
    for (const nat of allNations) {
      const count = clubXNationMap.get(`${club.value}__${nat.value}`) || 0;
      clubXNationCounts.push(count);
    }
  }

  // 3. Batch Club x Competition
  // For domestic leagues: player played for club AND player played in domestic league (another club in that league or same club)
  // For continental: player played for club AND player has appearance in continental cup
  const clubXCompCounts: number[] = [];
  for (const club of allClubs) {
    for (const comp of allComps) {
      if (isObviousClubLeaguePair(club, comp)) continue;
      const isContinental = ["CL", "EL", "UCOL", "FIWC", "EURO", "COPA"].includes(comp.value);
      const compCodes =
        comp.value === "CL" ? ["CL", "CLQ"] :
        comp.value === "EL" ? ["EL", "ELQ"] :
        comp.value === "UCOL" ? ["UCOL", "ECLQ"] :
        [comp.value];

      let count = 0;
      if (isContinental) {
        const res = await db.$queryRaw<Array<{ cnt: bigint }>>(
          Prisma.sql`
            SELECT COUNT(DISTINCT pc."playerId") as cnt
            FROM player_clubs pc
            WHERE pc."clubId" = ${club.value}
              AND EXISTS (
                SELECT 1 FROM appearances a
                WHERE a."playerId" = pc."playerId" AND a."competitionId" = ANY(${compCodes}::text[])
              )
          `
        );
        count = Number(res[0]?.cnt || 0);
      } else {
        const res = await db.$queryRaw<Array<{ cnt: bigint }>>(
          Prisma.sql`
            SELECT COUNT(DISTINCT pc1."playerId") as cnt
            FROM player_clubs pc1
            WHERE pc1."clubId" = ${club.value}
              AND EXISTS (
                SELECT 1 FROM player_clubs pc2
                JOIN clubs c2 ON pc2."clubId" = c2.id
                WHERE pc2."playerId" = pc1."playerId" AND c2."domesticCompetitionId" = ${comp.value}
              )
          `
        );
        count = Number(res[0]?.cnt || 0);
      }
      clubXCompCounts.push(count);
    }
  }

  // 4. Batch Nation x Competition
  const nationXCompCounts: number[] = [];
  for (const nat of allNations) {
    for (const comp of allComps) {
      const isContinental = ["CL", "EL", "UCOL", "FIWC", "EURO", "COPA"].includes(comp.value);
      const compCodes =
        comp.value === "CL" ? ["CL", "CLQ"] :
        comp.value === "EL" ? ["EL", "ELQ"] :
        comp.value === "UCOL" ? ["UCOL", "ECLQ"] :
        [comp.value];

      let count = 0;
      if (isContinental) {
        const res = await db.$queryRaw<Array<{ cnt: bigint }>>(
          Prisma.sql`
            SELECT COUNT(DISTINCT p.id) as cnt
            FROM players p
            JOIN countries c ON p."nationalityId" = c.id
            WHERE c.name = ${nat.value}
              AND EXISTS (
                SELECT 1 FROM appearances a
                WHERE a."playerId" = p.id AND a."competitionId" = ANY(${compCodes}::text[])
              )
          `
        );
        count = Number(res[0]?.cnt || 0);
      } else {
        const res = await db.$queryRaw<Array<{ cnt: bigint }>>(
          Prisma.sql`
            SELECT COUNT(DISTINCT p.id) as cnt
            FROM players p
            JOIN countries c ON p."nationalityId" = c.id
            JOIN player_clubs pc ON pc."playerId" = p.id
            JOIN clubs cl ON pc."clubId" = cl.id
            WHERE c.name = ${nat.value} AND cl."domesticCompetitionId" = ${comp.value}
          `
        );
        count = Number(res[0]?.cnt || 0);
      }
      nationXCompCounts.push(count);
    }
  }

  // 5. Competition x Competition
  const compXCompCounts: number[] = [];
  for (let i = 0; i < allComps.length; i++) {
    for (let j = i + 1; j < allComps.length; j++) {
      const c1 = allComps[i];
      const c2 = allComps[j];
      const isCont1 = ["CL", "EL", "UCOL", "FIWC", "EURO", "COPA"].includes(c1.value);
      const isCont2 = ["CL", "EL", "UCOL", "FIWC", "EURO", "COPA"].includes(c2.value);

      const compCodes1 = c1.value === "CL" ? ["CL", "CLQ"] : c1.value === "EL" ? ["EL", "ELQ"] : c1.value === "UCOL" ? ["UCOL", "ECLQ"] : [c1.value];
      const compCodes2 = c2.value === "CL" ? ["CL", "CLQ"] : c2.value === "EL" ? ["EL", "ELQ"] : c2.value === "UCOL" ? ["UCOL", "ECLQ"] : [c2.value];

      const cond1 = isCont1
        ? Prisma.sql`EXISTS (SELECT 1 FROM appearances a1 WHERE a1."playerId" = p.id AND a1."competitionId" = ANY(${compCodes1}::text[]))`
        : Prisma.sql`EXISTS (SELECT 1 FROM player_clubs pc1 JOIN clubs cl1 ON pc1."clubId" = cl1.id WHERE pc1."playerId" = p.id AND cl1."domesticCompetitionId" = ${c1.value})`;

      const cond2 = isCont2
        ? Prisma.sql`EXISTS (SELECT 1 FROM appearances a2 WHERE a2."playerId" = p.id AND a2."competitionId" = ANY(${compCodes2}::text[]))`
        : Prisma.sql`EXISTS (SELECT 1 FROM player_clubs pc2 JOIN clubs cl2 ON pc2."clubId" = cl2.id WHERE pc2."playerId" = p.id AND cl2."domesticCompetitionId" = ${c2.value})`;

      const res = await db.$queryRaw<Array<{ cnt: bigint }>>(
        Prisma.sql`
          SELECT COUNT(DISTINCT p.id) as cnt
          FROM players p
          WHERE ${cond1} AND ${cond2}
        `
      );
      compXCompCounts.push(Number(res[0]?.cnt || 0));
    }
  }

  const allPairs = [
    ...clubXClubCounts,
    ...clubXNationCounts,
    ...clubXCompCounts,
    ...nationXCompCounts,
    ...compXCompCounts,
  ];

  const duration = Math.round(performance.now() - startTime);
  console.log(`\nCompleted batch distribution analysis in ${duration}ms!`);

  console.log("\n================ DISTRIBUTION SUMMARY ================");
  console.log(`Club x Nation (${clubXNationCounts.length} pairs):`);
  console.table(calculatePercentiles(clubXNationCounts));

  console.log(`\nClub x Competition (${clubXCompCounts.length} pairs):`);
  console.table(calculatePercentiles(clubXCompCounts));

  console.log(`\nNation x Competition (${nationXCompCounts.length} pairs):`);
  console.table(calculatePercentiles(nationXCompCounts));

  console.log(`\nCompetition x Competition (${compXCompCounts.length} pairs):`);
  console.table(calculatePercentiles(compXCompCounts));

  console.log(`\nClub x Club (${clubXClubCounts.length} pairs):`);
  console.table(calculatePercentiles(clubXClubCounts));

  console.log(`\nOVERALL All Valid Pairs (${allPairs.length} pairs):`);
  console.table(calculatePercentiles(allPairs));

  const buckets = {
    "0 (Unsolvable)": allPairs.filter((c) => c === 0).length,
    "1 - 2 (Very low / Expert)": allPairs.filter((c) => c >= 1 && c <= 2).length,
    "3 - 5 (Low / Hard)": allPairs.filter((c) => c >= 3 && c <= 5).length,
    "6 - 10 (Medium)": allPairs.filter((c) => c >= 6 && c <= 10).length,
    "11 - 20 (High / Easy)": allPairs.filter((c) => c >= 11 && c <= 20).length,
    "21+ (Very High / Easy)": allPairs.filter((c) => c > 20).length,
  };
  console.log("\nCandidate Count Buckets:");
  console.table(buckets);

  await db.$disconnect();
}

main().catch(console.error);
