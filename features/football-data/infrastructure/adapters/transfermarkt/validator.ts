/**
 * Dataset Relational Integrity & Schema Validator
 * Validates entity relationships before database persistence.
 * Following docs/handbook/10_DATA_PROVIDER_ARCHITECTURE.md #30
 */

import type { RawDatasetPackage } from "./schemas";
import { RawDatasetPackageSchema } from "./schemas";

export interface ValidationStats {
  importedCountries: number;
  importedClubs: number;
  importedPlayers: number;
  importedPlayerClubs: number;
  importedTransfers: number;
  skippedRecords: number;
  warningCount: number;
}

export interface ValidationResult {
  isValid: boolean;
  stats: ValidationStats;
  errors: string[];
  warnings: string[];
  validatedData?: RawDatasetPackage;
}

export class DatasetValidator {
  validate(data: unknown): ValidationResult {
    const errors: string[] = [];
    const warnings: string[] = [];

    // 1. Zod Schema Validation
    const parsed = RawDatasetPackageSchema.safeParse(data);
    if (!parsed.success) {
      for (const issue of parsed.error.issues) {
        errors.push(`[Schema Error] ${issue.path.join(".")}: ${issue.message}`);
      }
      return {
        isValid: false,
        stats: {
          importedCountries: 0,
          importedClubs: 0,
          importedPlayers: 0,
          importedPlayerClubs: 0,
          importedTransfers: 0,
          skippedRecords: 0,
          warningCount: 0,
        },
        errors,
        warnings,
      };
    }

    const pkg = parsed.data;

    // 2. Duplicate Detection within dataset
    const seenCountryIds = new Set<string>();
    const seenClubIds = new Set<string>();
    const seenPlayerIds = new Set<string>();

    for (const c of pkg.countries) {
      const idStr = String(c.country_id);
      if (seenCountryIds.has(idStr)) {
        errors.push(`[Duplicate Country ID] Found multiple countries with ID '${idStr}' (${c.name}).`);
      }
      seenCountryIds.add(idStr);
    }

    for (const club of pkg.clubs) {
      const idStr = String(club.club_id);
      if (seenClubIds.has(idStr)) {
        errors.push(`[Duplicate Club ID] Found multiple clubs with ID '${idStr}' (${club.name}).`);
      }
      seenClubIds.add(idStr);

      // Check Club Country Reference
      if (!seenCountryIds.has(String(club.country_id)) && !club.country_name) {
        warnings.push(`[Orphan Club Country] Club '${club.name}' references unknown country ID '${club.country_id}'.`);
      }
    }

    for (const p of pkg.players) {
      const idStr = String(p.player_id);
      if (seenPlayerIds.has(idStr)) {
        errors.push(`[Duplicate Player ID] Found multiple players with ID '${idStr}' (${p.name}).`);
      }
      seenPlayerIds.add(idStr);

      // Check Nationality
      if (p.country_id && !seenCountryIds.has(String(p.country_id)) && !p.country_of_citizenship) {
        warnings.push(`[Unknown Nationality] Player '${p.name}' references unknown country ID '${p.country_id}'.`);
      }

      // Check Current Club
      if (p.current_club_id && !seenClubIds.has(String(p.current_club_id))) {
        warnings.push(`[Unknown Current Club] Player '${p.name}' references unknown club ID '${p.current_club_id}'.`);
      }
    }

    // 3. Validate Player-Clubs
    let validPlayerClubsCount = 0;
    let skippedCount = 0;

    for (const pc of pkg.player_clubs) {
      const pId = String(pc.player_id);
      const cId = String(pc.club_id);

      if (!seenPlayerIds.has(pId)) {
        warnings.push(`[Orphan PlayerClub] references unknown player ID '${pId}'. Skipped.`);
        skippedCount++;
        continue;
      }
      if (!seenClubIds.has(cId)) {
        warnings.push(`[Orphan PlayerClub] references unknown club ID '${cId}'. Skipped.`);
        skippedCount++;
        continue;
      }
      if (pc.end_year && pc.end_year < pc.start_year) {
        warnings.push(`[Invalid Career Dates] Player '${pId}' at club '${cId}' has endYear (${pc.end_year}) < startYear (${pc.start_year}).`);
      }
      validPlayerClubsCount++;
    }

    // 4. Validate Transfers
    let validTransfersCount = 0;
    for (const t of pkg.transfers) {
      const pId = String(t.player_id);
      const toId = String(t.to_club_id);
      const fromId = t.from_club_id ? String(t.from_club_id) : null;

      if (!seenPlayerIds.has(pId)) {
        warnings.push(`[Orphan Transfer] references unknown player ID '${pId}'. Skipped.`);
        skippedCount++;
        continue;
      }
      if (!seenClubIds.has(toId)) {
        warnings.push(`[Orphan Transfer Destination] references unknown to_club_id '${toId}'. Skipped.`);
        skippedCount++;
        continue;
      }
      if (fromId && !seenClubIds.has(fromId)) {
        warnings.push(`[Unknown Transfer Origin] references unknown from_club_id '${fromId}'.`);
      }
      if (fromId && fromId === toId) {
        warnings.push(`[Identical Transfer Clubs] Transfer for player '${pId}' has identical from_club and to_club '${toId}'.`);
      }
      validTransfersCount++;
    }

    const isValid = errors.length === 0;

    return {
      isValid,
      stats: {
        importedCountries: pkg.countries.length,
        importedClubs: pkg.clubs.length,
        importedPlayers: pkg.players.length,
        importedPlayerClubs: validPlayerClubsCount,
        importedTransfers: validTransfersCount,
        skippedRecords: skippedCount,
        warningCount: warnings.length,
      },
      errors,
      warnings,
      validatedData: isValid ? pkg : undefined,
    };
  }
}
