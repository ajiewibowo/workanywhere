// lib/programmatic/seo/role-jsonld.ts

/**
 * Input minimal untuk membangun JSON-LD schema Occupation
 * untuk role pages WA.pro.
 */
export interface RoleJsonLdInput {
  slug: string;
  title: string;
  /**
   * Description utama, biasanya dari:
   * - semantic.shortSummary
   * - atau role.seoDescription
   */
  description?: string | null;
  /**
   * Skills gabungan dari:
   * - semantic.coreSkills
   * - RoleConfig (keySkills / keywords / dsb.)
   */
  skills?: string[];
}

/**
 * Base URL canonical WA.pro.
 * NOTE: kalau suatu saat domain berubah, cukup update di sini.
 */
const BASE_URL = "https://www.workanywhere.pro";

/**
 * Utility kecil: trim + drop string kosong/null.
 */
function normalizeDescription(
  value: string | null | undefined
): string | undefined {
  if (!value) return undefined;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : undefined;
}

/**
 * Utility: normalisasi list skills
 * - buang null/empty
 * - trim
 * - deduplicate (case-insensitive sederhana)
 * - batasi max N skill
 */
function normalizeSkills(
  skills: string[] | undefined,
  max = 10
): string[] | undefined {
  if (!skills || skills.length === 0) return undefined;

  const seen = new Set<string>();
  const result: string[] = [];

  for (const raw of skills) {
    if (!raw) continue;
    const trimmed = raw.trim();
    if (!trimmed) continue;

    const key = trimmed.toLowerCase();
    if (seen.has(key)) continue;

    seen.add(key);
    result.push(trimmed);

    if (result.length >= max) break;
  }

  return result.length > 0 ? result : undefined;
}

/**
 * Utility: build fallback description ketika:
 * - semantic description kosong
 * - seoDescription kosong
 *
 * Menggunakan kombinasi title + skills (kalau ada).
 */
function buildFallbackDescription(
  title: string,
  skills: string[] | undefined
): string {
  const base = `Remote ${title} roles on WorkAnywhere.pro.`;

  if (!skills || skills.length === 0) {
    return base;
  }

  const topSkills = skills.slice(0, 3).join(", ");
  return `${base} Typical roles work with ${topSkills}.`;
}

/**
 * Membangun object JSON-LD Occupation untuk role.
 *
 * Catatan:
 * - Tidak ada side-effect / IO.
 * - Tidak bergantung ke Next.js / React.
 * - Hanya compose object plain JS.
 */
export function buildRoleJsonLd(
  input: RoleJsonLdInput
): Record<string, unknown> {
  const slug = input.slug.trim();
  const title = input.title.trim();

  // Safety: minimal guard, kalau sampai kosong, fallback generik.
  const safeTitle = title.length > 0 ? title : "Remote Role";
  const safeSlug = slug.length > 0 ? slug : "remote-role";

  const normalizedSkills = normalizeSkills(input.skills, 10);
  const primaryDescription = normalizeDescription(input.description ?? undefined);

  const description =
    primaryDescription ?? buildFallbackDescription(safeTitle, normalizedSkills);

  const url = `${BASE_URL}/remote-jobs/${safeSlug}`;

  const schema: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "Occupation",
    name: safeTitle,
    url,
    description,
    occupationalCategory: `Remote ${safeTitle}`,
    occupationLocation: {
      "@type": "DefinedRegion",
      name: "Remote",
    },
  };

  if (normalizedSkills && normalizedSkills.length > 0) {
    schema.skills = normalizedSkills;
  }

  return schema;
}

/**
 * Helper untuk mengubah schema object menjadi string JSON
 * yang siap di-inject ke:
 *
 * <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd }} />
 */
export function stringifyRoleJsonLd(input: RoleJsonLdInput): string {
  const schema = buildRoleJsonLd(input);

  // JSON.stringify tanpa indentation untuk payload kecil & rapi.
  return JSON.stringify(schema);
}
