import { db } from "../server/db/client";

async function main() {
  console.log("=== SNEIJDER INVESTIGATION ===");
  const sneijders = await db.player.findMany({
    where: {
      OR: [
        { fullName: { contains: "Sneijder", mode: "insensitive" } },
        { displayName: { contains: "Sneijder", mode: "insensitive" } }
      ]
    },
    include: {
      playerClubs: {
        include: { club: true }
      },
      transfers: {
        include: { toClub: true, fromClub: true },
        orderBy: { transferYear: "asc" }
      },
      nationality: true
    }
  });

  for (const s of sneijders) {
    console.log(`Player ID: ${s.id}, Name: ${s.fullName}, Display: ${s.displayName}, Nat: ${s.nationality.name}`);
    console.log("  PlayerClubs:", s.playerClubs.map(pc => `${pc.club.name} (${pc.club.id}) [${pc.startYear}-${pc.endYear}]`));
    console.log("  Transfers:", s.transfers.map(t => `${t.fromClub?.name} (${t.fromClubId}) -> ${t.toClub?.name} (${t.toClub?.id}) [${t.transferYear}, loan: ${t.isLoan}]`));
  }

  console.log("\n=== WIJNALDUM INVESTIGATION ===");
  const wijnaldums = await db.player.findMany({
    where: {
      OR: [
        { fullName: { contains: "Wijnaldum", mode: "insensitive" } },
        { displayName: { contains: "Wijnaldum", mode: "insensitive" } }
      ]
    },
    include: {
      playerClubs: {
        include: { club: true }
      },
      transfers: {
        include: { toClub: true, fromClub: true },
        orderBy: { transferYear: "asc" }
      },
      nationality: true
    }
  });

  for (const w of wijnaldums) {
    console.log(`Player ID: ${w.id}, Name: ${w.fullName}, Display: ${w.displayName}, Nat: ${w.nationality.name}`);
    console.log("  PlayerClubs:", w.playerClubs.map(pc => `${pc.club.name} (${pc.club.id}) [${pc.startYear}-${pc.endYear}]`));
    console.log("  Transfers:", w.transfers.map(t => `${t.fromClub?.name} (${t.fromClubId}) -> ${t.toClub?.name} (${t.toClub?.id}) [${t.transferYear}, loan: ${t.isLoan}]`));
  }

  console.log("\n=== PSG CLUBS IN DB ===");
  const psgClubs = await db.club.findMany({
    where: {
      name: { contains: "Paris", mode: "insensitive" }
    }
  });
  console.log("PSG Clubs:", psgClubs.map(c => ({ id: c.id, name: c.name })));

  console.log("\n=== TIER_1_CLUBS vs DB ===");
  const t1Ids = ["418", "131", "985", "281", "31", "11", "631", "27", "583", "506", "5", "46", "13", "16", "148"];
  const dbClubs = await db.club.findMany({
    where: { id: { in: t1Ids } }
  });
  console.log("Tier 1 clubs found:", dbClubs.map(c => ({ id: c.id, name: c.name })));
}

main().catch(console.error).finally(() => process.exit(0));
