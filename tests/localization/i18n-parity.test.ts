/**
 * Static Localization (i18n) Parity Test Suite
 * Validates that all supported locale dictionaries (tr, es, fr, it) have 100% key parity
 * with the source-of-truth English dictionary (en.json), including placeholder matching.
 */

import { describe, it, expect } from "vitest";
import enDict from "../../lib/i18n/dictionaries/en.json";
import trDict from "../../lib/i18n/dictionaries/tr.json";
import esDict from "../../lib/i18n/dictionaries/es.json";
import frDict from "../../lib/i18n/dictionaries/fr.json";
import itDict from "../../lib/i18n/dictionaries/it.json";

function extractLeaves(obj: Record<string, unknown>, prefix = ""): Record<string, string> {
  const leaves: Record<string, string> = {};
  for (const [key, value] of Object.entries(obj)) {
    const fullPath = prefix ? `${prefix}.${key}` : key;
    if (typeof value === "object" && value !== null) {
      Object.assign(leaves, extractLeaves(value as Record<string, unknown>, fullPath));
    } else if (typeof value === "string") {
      leaves[fullPath] = value;
    }
  }
  return leaves;
}

function extractPlaceholders(text: string): string[] {
  const matches = text.match(/\{(\w+)\}/g) || [];
  return matches.map((m) => m.replace(/[{}]/g, "")).sort();
}

describe("i18n Dictionary Parity & Integrity", () => {
  const enLeaves = extractLeaves(enDict);
  const targetDictionaries = [
    { name: "tr (Turkish)", dict: trDict },
    { name: "es (Spanish)", dict: esDict },
    { name: "fr (French)", dict: frDict },
    { name: "it (Italian)", dict: itDict },
  ];

  it("should have 100% key parity across all non-English dictionaries", () => {
    const enKeys = Object.keys(enLeaves).sort();

    for (const { name, dict } of targetDictionaries) {
      const targetLeaves = extractLeaves(dict);
      const targetKeys = Object.keys(targetLeaves).sort();

      const missingKeys = enKeys.filter((k) => !(k in targetLeaves));
      const extraKeys = targetKeys.filter((k) => !(k in enLeaves));

      expect(
        missingKeys,
        `Dictionary ${name} is missing keys from en.json: ${missingKeys.join(", ")}`
      ).toEqual([]);

      expect(
        extraKeys,
        `Dictionary ${name} has extra keys not present in en.json: ${extraKeys.join(", ")}`
      ).toEqual([]);
    }
  });

  it("should have matching interpolation placeholders across all languages", () => {
    for (const [key, enText] of Object.entries(enLeaves)) {
      const enParams = extractPlaceholders(enText);

      for (const { name, dict } of targetDictionaries) {
        const targetLeaves = extractLeaves(dict);
        const targetText = targetLeaves[key];

        if (targetText !== undefined) {
          const targetParams = extractPlaceholders(targetText);
          expect(
            targetParams,
            `Placeholder mismatch in ${name} for key "${key}". Expected [${enParams.join(
              ", "
            )}], got [${targetParams.join(", ")}]`
          ).toEqual(enParams);
        }
      }
    }
  });
});
