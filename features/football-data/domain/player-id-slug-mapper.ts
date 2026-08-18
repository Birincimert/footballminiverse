/**
 * Canonical Player ID <-> Slug & Media Path Mapper
 * Ensures deterministic resolution between numerical Transfermarkt IDs, canonical slugs, and asset paths.
 */

export interface PlayerMediaMapping {
  id: string;
  slug: string;
  knownAliases?: string[];
}

export const KNOWN_PLAYER_MAPPINGS: PlayerMediaMapping[] = [
  { id: "28003", slug: "lionel-messi", knownAliases: ["messi", "leo messi"] },
  { id: "8198", slug: "cristiano-ronaldo", knownAliases: ["ronaldo", "cr7"] },
  { id: "28282", slug: "luka-modric", knownAliases: ["modric"] },
  { id: "3207", slug: "thierry-henry", knownAliases: ["henry"] },
  { id: "139208", slug: "virgil-van-dijk", knownAliases: ["van dijk"] },
  { id: "357662", slug: "declan-rice", knownAliases: ["rice"] },
  { id: "655488", slug: "gabriel-martinelli", knownAliases: ["martinelli"] },
  { id: "502821", slug: "gabriel-martinelli" },
  { id: "480692", slug: "luis-diaz", knownAliases: ["diaz"] },
  { id: "412363", slug: "rodrygo" },
  { id: "478573", slug: "rodrygo" },
  { id: "405398", slug: "takefusa-kubo", knownAliases: ["kubo"] },
  { id: "455661", slug: "takefusa-kubo" },
  { id: "401530", slug: "victor-osimhen", knownAliases: ["osimhen"] },
  { id: "598577", slug: "victor-osimhen" },
  { id: "495666", slug: "william-saliba", knownAliases: ["saliba"] },
  { id: "566723", slug: "william-saliba" },
  { id: "342229", slug: "kylian-mbappe", knownAliases: ["mbappe"] },
  { id: "418560", slug: "erling-haaland", knownAliases: ["haaland"] },
  { id: "148455", slug: "mohamed-salah", knownAliases: ["salah"] },
  { id: "88755", slug: "kevin-de-bruyne", knownAliases: ["de bruyne"] },
  { id: "371998", slug: "vinicius-junior", knownAliases: ["vinicius", "vini jr"] },
  { id: "580195", slug: "jude-bellingham", knownAliases: ["bellingham"] },
  { id: "3455", slug: "zinedine-zidane", knownAliases: ["zidane"] },
  { id: "7349", slug: "ronaldinho" },
  { id: "3373", slug: "ronaldo-nazario", knownAliases: ["r9", "ronaldo nazario"] },
  { id: "937958", slug: "lamine-yamal", knownAliases: ["yamal"] },
];

const idToSlugMap = new Map<string, string>();
const slugToIdMap = new Map<string, string>();

for (const m of KNOWN_PLAYER_MAPPINGS) {
  idToSlugMap.set(m.id, m.slug);
  slugToIdMap.set(m.slug, m.id);
}

/**
 * Resolves player slug from ID or returns normalized fallback
 */
export function getSlugForPlayerId(id?: string | null): string | null {
  if (!id) return null;
  return idToSlugMap.get(id) || null;
}

/**
 * Resolves player numeric ID from slug or returns null
 */
export function getPlayerIdForSlug(slug?: string | null): string | null {
  if (!slug) return null;
  return slugToIdMap.get(slug) || null;
}

/**
 * Returns candidate directory keys (e.g. ['28003', 'lionel-messi']) to inspect for media variants
 */
export function getPlayerCandidateMediaKeys(playerId?: string | null, slug?: string | null): string[] {
  const keys = new Set<string>();

  if (playerId) {
    keys.add(playerId);
    const mappedSlug = idToSlugMap.get(playerId);
    if (mappedSlug) keys.add(mappedSlug);
  }

  if (slug) {
    keys.add(slug);
    const mappedId = slugToIdMap.get(slug);
    if (mappedId) keys.add(mappedId);
  }

  return Array.from(keys).filter(Boolean);
}
