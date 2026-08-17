import { readFileSync } from "fs";
import { resolve } from "path";
import { describe, expect, it } from "vitest";
import { TransfermarktDatasetImporter } from "../../features/football-data";

describe("TransfermarktDatasetImporter ETL Pipeline", () => {
  const importer = new TransfermarktDatasetImporter();
  const fixturePath = resolve(process.cwd(), "data/fixtures/transfermarkt-sample/dataset.json");

  it("imports and normalizes the sample fixture dataset successfully", async () => {
    const rawContent = readFileSync(fixturePath, "utf-8");
    const json = JSON.parse(rawContent);

    const result = await importer.import(json);
    expect(result.success).toBe(true);
    expect(result.errors).toHaveLength(0);
    expect(result.dataRelease).toBeDefined();
    expect(result.dataRelease?.version).toBe("2026.08.15");
    expect(result.dataRelease?.sourceProvider).toBe("transfermarkt");
    expect(result.dataRelease?.checksum).toBeDefined();
    expect(result.dataRelease?.checksum?.length).toBe(64); // SHA-256 hex string

    expect(result.stats.importedPlayers).toBeGreaterThan(5);
    expect(result.stats.importedClubs).toBeGreaterThan(5);
    expect(result.stats.importedCountries).toBeGreaterThan(5);
  });

  it("fails deterministically on corrupt dataset without crashing", async () => {
    const corruptPayload = {
      manifest: {
        release_version: "", // Invalid empty version
        data_date: "",
      },
      countries: "invalid-not-array",
      clubs: [],
      players: [],
    };

    const result = await importer.import(corruptPayload);
    expect(result.success).toBe(false);
    expect(result.errors.length).toBeGreaterThan(0);
  });
});
