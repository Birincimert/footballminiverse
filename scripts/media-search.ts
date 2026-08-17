/**
 * CLI Tool: Search Media Candidates & Inspect License/Identity Match Breakdown
 * Supports Openverse & Wikimedia Commons
 * Usage: npx tsx scripts/media-search.ts --query "Lionel Messi" [--provider all|openverse|wikimedia]
 */

import {
  MediaIdentityMatcher,
  OpenverseSearchProvider,
  StrictLicenseVerifier,
  WikimediaCommonsSearchProvider,
  type EntityTarget,
  type IMediaSearchProvider,
} from "../features/media";

async function main() {
  const args = process.argv.slice(2);
  let query = "";
  let entityType: any = "PLAYER";
  let providerChoice = "all";

  for (let i = 0; i < args.length; i++) {
    if (args[i] === "--query" && args[i + 1]) {
      query = args[++i];
    } else if (args[i] === "--type" && args[i + 1]) {
      entityType = args[++i].toUpperCase();
    } else if (args[i] === "--provider" && args[i + 1]) {
      providerChoice = args[++i].toLowerCase();
    }
  }

  if (!query && args.length > 0 && !args[0].startsWith("--")) {
    query = args.join(" ");
  }

  if (!query) {
    console.log("Usage: npx tsx scripts/media-search.ts --query <name> [--type PLAYER|CLUB|COUNTRY] [--provider all|openverse|wikimedia]");
    process.exit(1);
  }

  console.log(`\n🔍 Searching [${providerChoice.toUpperCase()}] (CC0/PDM only) for: "${query}" [Type: ${entityType}]...\n`);

  const providers: IMediaSearchProvider[] = [];
  if (providerChoice === "all" || providerChoice === "openverse") {
    providers.push(new OpenverseSearchProvider());
  }
  if (providerChoice === "all" || providerChoice === "wikimedia") {
    providers.push(new WikimediaCommonsSearchProvider());
  }

  const licenseVerifier = new StrictLicenseVerifier();
  const identityMatcher = new MediaIdentityMatcher();

  const targetEntity: EntityTarget = {
    entityType,
    entityId: "test-query",
    name: query,
  };

  for (const prov of providers) {
    console.log(`--- Provider: ${prov.providerName.toUpperCase()} ---`);
    const candidates = await prov.searchCandidates(query, { limit: 8 });
    console.log(`Found ${candidates.length} candidates:\n`);

    candidates.forEach((cand, idx) => {
      console.log(`[${idx + 1}] Title:   ${cand.title}`);
      console.log(`    URL:     ${cand.url}`);
      console.log(`    License: ${cand.license} (${cand.licenseUrl || "No license URL"})`);
      console.log(`    Creator: ${cand.creator || "Unknown"}`);
      console.log(`    Source:  ${cand.source} via ${cand.provider}`);

      const licCheck = licenseVerifier.verifyLicense(cand);
      if (licCheck.isValid) {
        console.log(`    🛡️ License Verification: ✅ PASSED (${licCheck.license?.licenseType})`);
      } else {
        console.log(`    🛡️ License Verification: ❌ REJECTED (${licCheck.rejectionReason})`);
      }

      const matchCheck = identityMatcher.matchCandidate(targetEntity, cand);
      console.log(`    👤 Identity Score:       ${matchCheck.totalScore.toFixed(2)} (${matchCheck.isMatch ? "✅ MATCH" : matchCheck.needsReview ? "⚠️ NEEDS REVIEW" : "❌ REJECTED"})`);
      matchCheck.signals.forEach((s) => {
        console.log(`       - ${s.signalName} (${s.scoreDelta > 0 ? "+" : ""}${s.scoreDelta.toFixed(2)}): ${s.reason}`);
      });
      console.log("");
    });
  }
}

main();
