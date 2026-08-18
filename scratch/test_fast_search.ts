import "dotenv/config";
import { Pool } from "pg";
import { normalizeSearchText } from "../features/football-data/infrastructure/search/text-normalizer";

const pool = new Pool({ connectionString: process.env.DATABASE_URL });

async function fastSearch(query: string, limit = 15) {
  const client = await pool.connect();
  try {
    const trimmed = query.trim();
    const rawNorm = normalizeSearchText(trimmed);
    const slugNorm = rawNorm.replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");

    const prefixPattern = `${rawNorm}%`;
    const slugPrefixPattern = `${slugNorm}%`;
    const wordPattern = `% ${rawNorm}%`;
    const slugWordPattern = `%-${slugNorm}%`;

    const sql = `
      SELECT p.id, p.slug, p."firstName", p."lastName", p."fullName", p."displayName",
             p."positionCategory", p."specificPosition", p."nationalityId", p."avatarUrl",
             p."currentClubId", p."marketValueEur", p."isRetired",
             c.id as "country_id", c.name as "country_name", c.code as "country_code", c."flagEmoji" as "country_flagEmoji"
      FROM players p
      LEFT JOIN countries c ON p."nationalityId" = c.id
      WHERE (
        LOWER(p.slug) LIKE $1
        OR LOWER(p."displayName") LIKE $2
        OR LOWER(p."lastName") LIKE $2
        OR LOWER(p."fullName") LIKE $2
        OR LOWER(p."displayName") LIKE $3
        OR LOWER(p.slug) LIKE $4
      )
      ORDER BY p."marketValueEur" DESC NULLS LAST, p."displayName" ASC
      LIMIT $5;
    `;

    const t0 = Date.now();
    const res = await client.query(sql, [slugPrefixPattern, prefixPattern, wordPattern, slugWordPattern, limit]);
    const elapsed = Date.now() - t0;
    return { rows: res.rows, elapsed };
  } finally {
    client.release();
  }
}

async function run() {
  console.log("Testing optimized SQL search latency...");
  const queries = ["artem do", "messi", "ronaldo", "mbappe", "arda guler", "dovbyk", "icardi", "muslera", "ar", "le"];
  for (const q of queries) {
    const { rows, elapsed } = await fastSearch(q);
    console.log(`Query "${q}" returned ${rows.length} rows in ${elapsed}ms. First: ${rows[0]?.displayName} (${rows[0]?.country_flagEmoji} ${rows[0]?.country_name})`);
  }
  await pool.end();
}

run();
