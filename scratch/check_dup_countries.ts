import { CANONICAL_COUNTRIES } from "../features/football-data/domain/country-catalog";

const ids = new Set<string>();
const codes = new Set<string>();

for (const c of CANONICAL_COUNTRIES) {
  if (ids.has(c.id)) {
    console.error(`Duplicate ID: ${c.id}`);
  }
  ids.add(c.id);

  if (codes.has(c.code)) {
    console.error(`Duplicate Code: ${c.code} in country ${c.id}`);
  }
  codes.add(c.code);
}

console.log(`Verified ${CANONICAL_COUNTRIES.length} countries. Total unique IDs: ${ids.size}, Unique Codes: ${codes.size}`);
