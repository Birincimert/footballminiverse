/**
 * Conservative Identity & Relevance Matcher
 * Protects domain integrity by enforcing strict thresholding and contradiction overrides
 */

import type {
  EntityTarget,
  IMediaIdentityMatcher,
} from "../../domain/contracts";
import type {
  IdentityMatchScore,
  IdentityMatchSignal,
  MediaCandidateItem,
} from "../../domain/value-objects";

function normalizeString(str: string): string {
  return str
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export class MediaIdentityMatcher implements IMediaIdentityMatcher {
  private readonly strongMatchThreshold = 0.85;
  private readonly standardMatchThreshold = 0.75;
  private readonly reviewThreshold = 0.40;

  matchCandidate(entity: EntityTarget, candidate: MediaCandidateItem): IdentityMatchScore {
    const signals: IdentityMatchSignal[] = [];
    let score = 0;

    const normEntityName = normalizeString(entity.name);
    const entityTokens = normEntityName.split(" ").filter((t) => t.length >= 2);

    const normCandidateTitle = normalizeString(candidate.title || "");
    const rawTags = (candidate.tags || []).join(" ");
    const normTags = normalizeString(rawTags);
    const candidateCorpus = `${normCandidateTitle} ${normTags}`;

    // 1. HARD DISQUALIFIERS (Unrelated domains, non-football sports, other professions)
    const negativeKeywords = [
      "basketball",
      "cricket",
      "baseball",
      "rugby",
      "american football",
      "tennis",
      "ice hockey",
      "golf",
      "boxing",
      "wrestling",
      "swimming",
      "politician",
      "senator",
      "minister",
      "prime minister",
      "mayor",
      "actor",
      "actress",
      "singer",
      "musician",
      "sculptor",
      "painter",
      "locomotive",
      "steam engine",
      "insect",
      "flower",
      "fossil",
      "bird",
      "railway",
      "church",
      "cathedral",
    ];

    for (const neg of negativeKeywords) {
      if (candidateCorpus.includes(neg)) {
        return {
          isMatch: false,
          needsReview: false,
          totalScore: 0,
          signals: [
            {
              signalName: "DISQUALIFIED_KEYWORD",
              scoreDelta: -1.0,
              reason: `Contains disqualifying domain keyword: "${neg}"`,
            },
          ],
          disqualificationReason: `Found unrelated subject keyword "${neg}" in media text`,
        };
      }
    }

    // 2. CONTRADICTION CHECK: Birth year / historical era mismatch
    if (entity.birthYear) {
      const yearMatches = candidateCorpus.match(/\b(18\d{2}|19\d{2}|20\d{2})\b/g);
      if (yearMatches) {
        const uniqueYears = Array.from(new Set(yearMatches.map(Number)));
        for (const yr of uniqueYears) {
          // Explicit birth/life year contradiction
          if (
            (candidateCorpus.includes(`born ${yr}`) ||
              candidateCorpus.includes(`${yr} births`)) &&
            Math.abs(yr - entity.birthYear) > 2
          ) {
            return {
              isMatch: false,
              needsReview: false,
              totalScore: 0,
              signals: [
                {
                  signalName: "BIRTH_YEAR_CONTRADICTION",
                  scoreDelta: -1.0,
                  reason: `Explicit candidate birth year (${yr}) contradicts entity birth year (${entity.birthYear})`,
                },
              ],
              disqualificationReason: `Birth year mismatch: candidate indicates ${yr}, entity was born ${entity.birthYear}`,
            };
          }

          // Historical era contradiction: candidate photo is dated before player was born
          if (yr < entity.birthYear - 5 && (normCandidateTitle.includes(String(yr)) || candidateCorpus.includes(`circa ${yr}`))) {
            return {
              isMatch: false,
              needsReview: false,
              totalScore: 0,
              signals: [
                {
                  signalName: "HISTORICAL_ERA_CONTRADICTION",
                  scoreDelta: -1.0,
                  reason: `Candidate year (${yr}) predates player birth (${entity.birthYear})`,
                },
              ],
              disqualificationReason: `Historical era contradiction: media dated ${yr} while player was born in ${entity.birthYear}`,
            };
          }
        }
      }
    }

    // 3. EXACT NAME MATCHING
    // For single-token monikers (e.g. "André", "Fred", "Beto"), check if candidate has unrelated surnames
    const isSingleTokenName = entityTokens.length === 1;
    const titleTokens = normCandidateTitle.split(" ").filter((t) => t.length >= 2);

    if (normCandidateTitle.includes(normEntityName)) {
      if (isSingleTokenName && titleTokens.length > 1) {
        // Check if any alternate names match the full candidate title
        const altMatches = (entity.alternateNames || []).some((alt) =>
          normalizeString(alt).split(" ").some((t) => normCandidateTitle.includes(t))
        );
        if (altMatches) {
          score += 0.50;
          signals.push({
            signalName: "MONIKER_WITH_ALTERNATE_NAME_MATCH",
            scoreDelta: 0.50,
            reason: `Moniker "${entity.name}" and alternate name matched in title`,
          });
        } else {
          // Conservative partial score for generic single word matching
          score += 0.30;
          signals.push({
            signalName: "SINGLE_TOKEN_NAME_PARTIAL",
            scoreDelta: 0.30,
            reason: `Single-word moniker "${entity.name}" matched; requires additional club/country context to verify`,
          });
        }
      } else if (normCandidateTitle === normEntityName && entityTokens.length >= 2) {
        score += 0.75;
        signals.push({
          signalName: "EXACT_FULL_NAME_TITLE_MATCH",
          scoreDelta: 0.75,
          reason: `Full name "${entity.name}" matched candidate title exactly`,
        });
      } else {
        score += 0.55;
        signals.push({
          signalName: "EXACT_NAME_IN_TITLE",
          scoreDelta: 0.55,
          reason: `Full name "${entity.name}" matched in title`,
        });
      }
    } else if (normTags.includes(normEntityName)) {
      score += 0.45;
      signals.push({
        signalName: "EXACT_NAME_IN_TAGS",
        scoreDelta: 0.45,
        reason: `Full name "${entity.name}" matched in tags/categories`,
      });
    } else {
      // Check token coverage
      const matchingTokens = entityTokens.filter((token) => candidateCorpus.includes(token));
      const tokenRatio = entityTokens.length > 0 ? matchingTokens.length / entityTokens.length : 0;

      if (tokenRatio >= 0.7) {
        const delta = 0.35 * tokenRatio;
        score += delta;
        signals.push({
          signalName: "PARTIAL_NAME_TOKEN_MATCH",
          scoreDelta: delta,
          reason: `${matchingTokens.length}/${entityTokens.length} name tokens matched: (${matchingTokens.join(", ")})`,
        });
      }
    }

    // 4. FOOTBALL CONTEXT REINFORCEMENT
    const footballTerms = [
      "football",
      "footballer",
      "soccer",
      "fifa",
      "uefa",
      "fc",
      "cf",
      "club",
      "stadium",
      "match",
      "player",
      "crest",
      "flag",
      "national team",
      "association football",
    ];
    const foundFootballTerms = footballTerms.filter((term) => candidateCorpus.includes(term));
    if (foundFootballTerms.length > 0) {
      const delta = Math.min(0.20, foundFootballTerms.length * 0.08);
      score += delta;
      signals.push({
        signalName: "FOOTBALL_CONTEXT_KEYWORDS",
        scoreDelta: delta,
        reason: `Football context verified with terms: ${foundFootballTerms.join(", ")}`,
      });
    }

    // 5. ENTITY-SPECIFIC REINFORCEMENT
    if (entity.entityType === "PLAYER") {
      // Club association
      if (entity.clubName && candidateCorpus.includes(normalizeString(entity.clubName))) {
        score += 0.20;
        signals.push({
          signalName: "CLUB_NAME_MATCH",
          scoreDelta: 0.20,
          reason: `Associated club "${entity.clubName}" matched in candidate metadata`,
        });
      }

      // Country / Nationality association
      if (entity.countryName && candidateCorpus.includes(normalizeString(entity.countryName))) {
        score += 0.15;
        signals.push({
          signalName: "COUNTRY_NAME_MATCH",
          scoreDelta: 0.15,
          reason: `Nationality "${entity.countryName}" matched in candidate metadata`,
        });
      }

      // Birth year association
      if (entity.birthYear && candidateCorpus.includes(String(entity.birthYear))) {
        score += 0.10;
        signals.push({
          signalName: "BIRTH_YEAR_MATCH",
          scoreDelta: 0.10,
          reason: `Birth year ${entity.birthYear} matched in candidate metadata`,
        });
      }
    } else if (entity.entityType === "CLUB") {
      if (entity.countryName && candidateCorpus.includes(normalizeString(entity.countryName))) {
        score += 0.20;
        signals.push({
          signalName: "CLUB_COUNTRY_MATCH",
          scoreDelta: 0.20,
          reason: `Club origin country "${entity.countryName}" matched`,
        });
      }
      if (
        candidateCorpus.includes("logo") ||
        candidateCorpus.includes("crest") ||
        candidateCorpus.includes("emblem") ||
        candidateCorpus.includes("shield")
      ) {
        score += 0.20;
        signals.push({
          signalName: "LOGO_CANDIDATE_MATCH",
          scoreDelta: 0.20,
          reason: `Logo/Crest keyword matched in candidate metadata`,
        });
      }
    } else if (entity.entityType === "COUNTRY" || entity.entityType === "NATIONAL_TEAM") {
      if (
        candidateCorpus.includes("flag") ||
        candidateCorpus.includes("national") ||
        candidateCorpus.includes("emblem") ||
        candidateCorpus.includes("coat of arms")
      ) {
        score += 0.25;
        signals.push({
          signalName: "FLAG_OR_EMBLEM_MATCH",
          scoreDelta: 0.25,
          reason: `Flag/Emblem keyword matched in candidate metadata`,
        });
      }
      if (entity.countryCode && candidateCorpus.includes(normalizeString(entity.countryCode))) {
        score += 0.15;
        signals.push({
          signalName: "COUNTRY_CODE_MATCH",
          scoreDelta: 0.15,
          reason: `Country code "${entity.countryCode}" matched`,
        });
      }
    } else if (entity.entityType === "COMPETITION") {
      if (
        candidateCorpus.includes("logo") ||
        candidateCorpus.includes("tournament") ||
        candidateCorpus.includes("league") ||
        candidateCorpus.includes("cup") ||
        candidateCorpus.includes("championship") ||
        candidateCorpus.includes("trophy") ||
        candidateCorpus.includes("emblem")
      ) {
        score += 0.25;
        signals.push({
          signalName: "COMPETITION_KEYWORD_MATCH",
          scoreDelta: 0.25,
          reason: `Competition/Tournament keyword matched in candidate metadata`,
        });
      }
    }

    const totalScore = Math.min(1.0, Math.max(0.0, score));

    // Determine match status based on strict tiers
    let isMatch = false;
    let needsReview = false;

    if (totalScore >= this.strongMatchThreshold) {
      isMatch = true;
    } else if (totalScore >= this.standardMatchThreshold) {
      // Must have football context reinforcement
      const hasFootballContext = signals.some((s) => s.signalName === "FOOTBALL_CONTEXT_KEYWORDS");
      if (hasFootballContext) {
        isMatch = true;
      } else {
        needsReview = true;
      }
    } else if (totalScore >= this.reviewThreshold) {
      needsReview = true;
    }

    return {
      isMatch,
      needsReview,
      totalScore,
      signals,
    };
  }
}
