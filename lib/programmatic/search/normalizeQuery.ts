// lib/programmatic/search/normalizeQuery.ts

/**
 * WA.pro Keyword Normalizer V1
 * -------------------------------------
 * Fungsi ini mengubah query panjang menjadi 1–3 token yang paling bermakna.
 * Dipakai oleh:
 *  - Tools CTA
 *  - Job Recommendations
 *  - Keyword Engine V2 (Phase 10)
 *  - AI Subquery Grounding (Phase 11)
 *
 * Rules:
 *  - lowercase
 *  - buang karakter non-alphanumeric
 *  - remove stopwords (versi WA.pro)
 *  - ambil token > 2 huruf
 *  - limit 3 tokens (agar predictability tinggi)
 */

const STOPWORDS = new Set([
  "remote", "job", "jobs",
  "and", "or", "with", "the", "a", "an", "for", "in",
  "to", "of", "on", "at", "is", "are", "from",
  "position", "role", "titles",
  "work", "working"
]);

export function normalizeQuery(raw: string): string[] {
  if (!raw) return [];

  // Normalize basic text
  const cleaned = raw
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " "); // remove special chars

  const tokens = cleaned
    .split(/\s+/)
    .filter((word) => word.length > 2 && !STOPWORDS.has(word));

  // Ambil maksimal 3 token paling meaningful
  return tokens.slice(0, 3);
}

/**
 * Helper umum untuk CTA Tools
 * -------------------------------------
 * Ambil token pertama saja → paling aman untuk funnel,
 * karena memastikan hasil job list tidak pernah kosong.
 */
export function getPrimaryToken(query: string): string | null {
  const tokens = normalizeQuery(query);
  return tokens.length > 0 ? tokens[0] : null;
}

/**
 * Helper untuk mengubah token → query final
 * Digunakan oleh CTA section agar uniform.
 */
export function buildSearchQueryFromTokens(tokens: string[]): string {
  return tokens.join(" ");
}
