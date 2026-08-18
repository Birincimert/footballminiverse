/**
 * Transfermarkt Dataset Normalizer & Mapper
 * Translates raw Transfermarkt/Kaggle records into canonical FootballMiniverse domain models.
 * Following docs/handbook/09_FOOTBALL_DOMAIN.md and 10_DATA_PROVIDER_ARCHITECTURE.md
 */

import type {
  Club,
  Country,
  ExternalIdentity,
  Player,
  PlayerClubHistory,
  Transfer,
} from "../../../domain/entities";
import type {
  PositionCategory,
  PreferredFoot,
  SpecificPosition,
} from "../../../domain/value-objects";
import { normalizeSearchText } from "../../search/text-normalizer";
import type {
  RawClubRecord,
  RawCountryRecord,
  RawPlayerClubRecord,
  RawPlayerRecord,
  RawTransferRecord,
} from "./schemas";

/**
 * Normalizes raw position strings to canonical PositionCategory
 */
export function normalizePositionCategory(rawPosition: string): PositionCategory {
  const normalized = rawPosition.toLowerCase();

  if (normalized.includes("goalkeeper") || normalized.includes("torwart") || normalized === "gk") {
    return "Goalkeeper";
  }

  if (
    normalized.includes("back") ||
    normalized.includes("defender") ||
    normalized.includes("defence") ||
    normalized.includes("abwehr") ||
    normalized.includes("cb") ||
    normalized.includes("lb") ||
    normalized.includes("rb") ||
    normalized.includes("sweeper")
  ) {
    return "Defender";
  }

  if (
    normalized.includes("midfield") ||
    normalized.includes("mittelfeld") ||
    normalized.includes("dm") ||
    normalized.includes("cm") ||
    normalized.includes("am") ||
    (normalized.includes("winger") && normalized.includes("midfield"))
  ) {
    return "Midfielder";
  }

  if (
    normalized.includes("forward") ||
    normalized.includes("striker") ||
    normalized.includes("attack") ||
    normalized.includes("sturm") ||
    normalized.includes("winger") ||
    normalized.includes("st") ||
    normalized.includes("cf") ||
    normalized.includes("lw") ||
    normalized.includes("rw") ||
    normalized.includes("second striker")
  ) {
    return "Forward";
  }

  // Default fallback for unmatched positions
  return "Midfielder";
}

/**
 * Normalizes specific position details
 */
export function normalizeSpecificPosition(rawPosition: string, subPosition?: string | null): SpecificPosition | string {
  const raw = (subPosition || rawPosition || "").trim();
  const candidate = raw.toLowerCase();

  if (!candidate || candidate === "missing" || candidate === "unknown") return "Midfielder";
  if (candidate.includes("goalkeeper") || candidate.includes("torwart")) return "Goalkeeper";
  if (candidate.includes("centre-back") || candidate.includes("center back") || candidate.includes("innenverteidiger")) return "Centre-Back";
  if (candidate.includes("left-back") || candidate.includes("linker verteidiger")) return "Left-Back";
  if (candidate.includes("right-back") || candidate.includes("rechter verteidiger")) return "Right-Back";
  if (candidate.includes("defensive midfield")) return "Defensive Midfield";
  if (candidate.includes("attacking midfield") || candidate.includes("offensive midfield")) return "Attacking Midfield";
  if (candidate.includes("central midfield") || candidate.includes("zentrales mittelfeld")) return "Central Midfield";
  if (candidate.includes("left winger") || candidate.includes("linksaußen")) return "Left Winger";
  if (candidate.includes("right winger") || candidate.includes("rechtsaußen")) return "Right Winger";
  if (candidate.includes("second striker") || candidate.includes("hängende spitze")) return "Second Striker";
  if (candidate.includes("centre-forward") || candidate.includes("center forward") || candidate.includes("mittelstürmer") || candidate.includes("striker")) return "Centre-Forward";

  return raw;
}

/**
 * Normalizes preferred foot
 */
export function normalizePreferredFoot(rawFoot?: string | null): PreferredFoot {
  if (!rawFoot) return "Unknown";
  const norm = rawFoot.toLowerCase().trim();
  if (norm.includes("left") || norm === "l") return "Left";
  if (norm.includes("right") || norm === "r") return "Right";
  if (norm.includes("both") || norm.includes("two") || norm === "b") return "Both";
  return "Unknown";
}

/**
 * Generates URL/Internal-friendly kebab slug
 */
export function generateCanonicalSlug(text: string): string {
  return normalizeSearchText(text)
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

/**
 * Derives a canonical country ID
 */
export function canonicalizeCountryId(rawId: string | number, name?: string): string {
  if (name) {
    return generateCanonicalSlug(name);
  }
  return generateCanonicalSlug(String(rawId));
}

/**
 * Derives a canonical club ID
 */
export function canonicalizeClubId(rawId: string | number, name?: string): string {
  if (name) {
    return generateCanonicalSlug(name);
  }
  return generateCanonicalSlug(String(rawId));
}

/**
 * Derives a canonical player ID
 */
export function canonicalizePlayerId(rawId: string | number, name?: string): string {
  if (name) {
    return generateCanonicalSlug(name);
  }
  return generateCanonicalSlug(String(rawId));
}

export class TransfermarktMapper {
  private readonly providerName = "transfermarkt";

  mapCountry(raw: RawCountryRecord): { country: Country; externalIdentity: ExternalIdentity } {
    const canonicalId = canonicalizeCountryId(raw.country_id, raw.name);
    const code = raw.code?.toUpperCase() || canonicalId.slice(0, 3).toUpperCase();
    const now = new Date();

    const country: Country = {
      id: canonicalId,
      name: raw.name.trim(),
      code,
      flagEmoji: raw.flag_emoji || "🌐",
      flagUrl: raw.flag_url || null,
      createdAt: now,
      updatedAt: now,
    };

    const externalIdentity: ExternalIdentity = {
      id: `${this.providerName}-country-${raw.country_id}`,
      entityType: "COUNTRY",
      internalId: canonicalId,
      provider: this.providerName,
      externalId: String(raw.country_id),
      createdAt: now,
      updatedAt: now,
    };

    return { country, externalIdentity };
  }

  mapClub(
    raw: RawClubRecord,
    countryIdMap: Map<string, string>
  ): { club: Club; externalIdentity: ExternalIdentity } {
    const canonicalId = canonicalizeClubId(raw.club_id, raw.name);
    const rawCountryId = String(raw.country_id);
    const resolvedCountryId = countryIdMap.get(rawCountryId) || canonicalizeCountryId(rawCountryId, raw.country_name || undefined);
    const now = new Date();

    const club: Club = {
      id: canonicalId,
      name: raw.name.trim(),
      shortName: raw.short_name?.trim() || raw.name.trim(),
      countryId: resolvedCountryId,
      logoUrl: raw.logo_url || null,
      foundedYear: raw.founded_year != null ? Number(raw.founded_year) : null,
      stadium: raw.stadium || null,
      primaryColor: raw.primary_color || null,
      createdAt: now,
      updatedAt: now,
    };

    const externalIdentity: ExternalIdentity = {
      id: `${this.providerName}-club-${raw.club_id}`,
      entityType: "CLUB",
      internalId: canonicalId,
      provider: this.providerName,
      externalId: String(raw.club_id),
      createdAt: now,
      updatedAt: now,
    };

    return { club, externalIdentity };
  }

  mapPlayer(
    raw: RawPlayerRecord,
    countryIdMap: Map<string, string>,
    clubIdMap: Map<string, string>
  ): { player: Player; externalIdentity: ExternalIdentity } {
    const canonicalId = canonicalizePlayerId(raw.player_id, raw.name);
    const slug = generateCanonicalSlug(raw.display_name || raw.name);
    const now = new Date();

    let nationalityId = "unknown";
    if (raw.country_id && countryIdMap.has(String(raw.country_id))) {
      nationalityId = countryIdMap.get(String(raw.country_id))!;
    } else if (raw.country_of_citizenship) {
      nationalityId = canonicalizeCountryId(raw.country_of_citizenship, raw.country_of_citizenship);
    }

    const currentClubId = raw.current_club_id
      ? clubIdMap.get(String(raw.current_club_id)) || canonicalizeClubId(String(raw.current_club_id))
      : null;

    let dob: Date | null = null;
    if (raw.date_of_birth) {
      const parsed = new Date(raw.date_of_birth);
      if (!isNaN(parsed.getTime())) {
        dob = parsed;
      }
    }

    const player: Player = {
      id: canonicalId,
      slug,
      firstName: raw.first_name || null,
      lastName: raw.last_name || null,
      fullName: raw.name.trim(),
      displayName: raw.display_name?.trim() || raw.name.trim(),
      knownAs: raw.known_as?.trim() || null,
      dateOfBirth: dob,
      nationalityId,
      heightCm: raw.height_in_cm != null ? Number(raw.height_in_cm) : null,
      preferredFoot: normalizePreferredFoot(raw.foot),
      positionCategory: normalizePositionCategory(raw.position),
      specificPosition: normalizeSpecificPosition(raw.position, raw.sub_position),
      avatarUrl: raw.image_url || null,
      isRetired: Boolean(raw.is_retired),
      trophiesWon: raw.trophies_won || [],
      currentClubId,
      createdAt: now,
      updatedAt: now,
    };

    const externalIdentity: ExternalIdentity = {
      id: `${this.providerName}-player-${raw.player_id}`,
      entityType: "PLAYER",
      internalId: canonicalId,
      provider: this.providerName,
      externalId: String(raw.player_id),
      createdAt: now,
      updatedAt: now,
    };

    return { player, externalIdentity };
  }

  mapPlayerClub(
    raw: RawPlayerClubRecord,
    playerIdMap: Map<string, string>,
    clubIdMap: Map<string, string>
  ): PlayerClubHistory | null {
    const resolvedPlayerId = playerIdMap.get(String(raw.player_id));
    const resolvedClubId = clubIdMap.get(String(raw.club_id));

    if (!resolvedPlayerId || !resolvedClubId) {
      return null;
    }

    const now = new Date();
    const startYear = Number(raw.start_year);

    return {
      id: `${resolvedPlayerId}-${resolvedClubId}-${startYear}`,
      playerId: resolvedPlayerId,
      clubId: resolvedClubId,
      startDate: raw.start_date ? new Date(raw.start_date) : null,
      endDate: raw.end_date ? new Date(raw.end_date) : null,
      startYear,
      endYear: raw.end_year != null ? Number(raw.end_year) : null,
      shirtNumber: raw.shirt_number != null ? Number(raw.shirt_number) : null,
      isCurrent: Boolean(raw.is_current),
      createdAt: now,
      updatedAt: now,
    };
  }

  mapTransfer(
    raw: RawTransferRecord,
    playerIdMap: Map<string, string>,
    clubIdMap: Map<string, string>
  ): Transfer | null {
    const resolvedPlayerId = playerIdMap.get(String(raw.player_id));
    const resolvedToClubId = clubIdMap.get(String(raw.to_club_id));
    const resolvedFromClubId = raw.from_club_id ? clubIdMap.get(String(raw.from_club_id)) || null : null;

    if (!resolvedPlayerId || !resolvedToClubId) {
      return null;
    }

    let transferDate: Date | null = null;
    if (raw.transfer_date) {
      const parsed = new Date(raw.transfer_date);
      if (!isNaN(parsed.getTime())) {
        transferDate = parsed;
      }
    }

    const transferYear = raw.transfer_year != null
      ? Number(raw.transfer_year)
      : (transferDate ? transferDate.getFullYear() : new Date().getFullYear());

    const now = new Date();

    return {
      id: raw.transfer_id ? String(raw.transfer_id) : `${resolvedPlayerId}-${transferYear}-${resolvedToClubId}`,
      playerId: resolvedPlayerId,
      fromClubId: resolvedFromClubId,
      toClubId: resolvedToClubId,
      transferDate,
      transferYear,
      fee: raw.fee_amount != null ? { amount: Number(raw.fee_amount), currency: raw.fee_currency || "EUR" } : null,
      isLoan: Boolean(raw.is_loan),
      isFree: Boolean(raw.is_free),
      createdAt: now,
      updatedAt: now,
    };
  }
}
