import { describe, expect, it } from "vitest";
import { DatasetValidator } from "../../features/football-data";

describe("Dataset Validation Pipeline", () => {
  const validator = new DatasetValidator();

  const validPayload = {
    manifest: {
      release_version: "2026.08.15",
      data_date: "2026-08-15T00:00:00Z",
      source_provider: "transfermarkt",
    },
    countries: [
      { country_id: "fr", name: "France", code: "FR" },
      { country_id: "es", name: "Spain", code: "ES" },
    ],
    clubs: [
      { club_id: "real-madrid", name: "Real Madrid", country_id: "es" },
      { club_id: "psg", name: "Paris Saint-Germain", country_id: "fr" },
    ],
    players: [
      {
        player_id: "1",
        name: "Kylian Mbappé",
        country_id: "fr",
        position: "Forward",
        current_club_id: "real-madrid",
      },
    ],
    player_clubs: [
      { player_id: "1", club_id: "psg", start_year: 2017, end_year: 2024 },
      { player_id: "1", club_id: "real-madrid", start_year: 2024, is_current: true },
    ],
    transfers: [
      { player_id: "1", from_club_id: "psg", to_club_id: "real-madrid", transfer_year: 2024 },
    ],
  };

  it("successfully validates a well-formed dataset package", () => {
    const result = validator.validate(validPayload);
    expect(result.isValid).toBe(true);
    expect(result.errors).toHaveLength(0);
    expect(result.stats.importedCountries).toBe(2);
    expect(result.stats.importedClubs).toBe(2);
    expect(result.stats.importedPlayers).toBe(1);
    expect(result.stats.importedPlayerClubs).toBe(2);
    expect(result.stats.importedTransfers).toBe(1);
  });

  it("detects duplicate player IDs and flags them as errors", () => {
    const duplicatePlayerPayload = {
      ...validPayload,
      players: [
        ...validPayload.players,
        {
          player_id: "1",
          name: "Fake Duplicate Player",
          country_id: "fr",
          position: "Forward",
        },
      ],
    };

    const result = validator.validate(duplicatePlayerPayload);
    expect(result.isValid).toBe(false);
    expect(result.errors.some((e) => e.includes("Duplicate Player ID"))).toBe(true);
  });

  it("detects schema violations (missing required fields)", () => {
    const invalidSchemaPayload = {
      manifest: {
        release_version: "",
      },
      countries: [],
      clubs: [],
      players: [],
    };

    const result = validator.validate(invalidSchemaPayload);
    expect(result.isValid).toBe(false);
    expect(result.errors.length).toBeGreaterThan(0);
  });

  it("warns about orphan relationships (e.g. transfer destination does not exist)", () => {
    const orphanTransferPayload = {
      ...validPayload,
      transfers: [
        { player_id: "1", from_club_id: "psg", to_club_id: "non-existent-club", transfer_year: 2024 },
      ],
    };

    const result = validator.validate(orphanTransferPayload);
    expect(result.isValid).toBe(true);
    expect(result.stats.skippedRecords).toBe(1);
    expect(result.warnings.some((w) => w.includes("Orphan Transfer Destination"))).toBe(true);
  });
});
