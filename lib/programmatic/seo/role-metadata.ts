// lib/programmatic/seo/role-metadata.ts

import { getRoleConfig } from "../role-factory/RoleFactory";
import type { ProgrammaticRoleConfig } from "../role-factory/ProgrammaticRoleConfig";
// SESUAIKAN path ini dengan lokasi sebenarnya role-semantic.json di project lu
import roleSemanticData from "../data/role-semantic.json";

type RoleConfig = ProgrammaticRoleConfig;

// Kita nggak mau terlalu strict di typing semantic karena struktur bisa evolve
type RoleSemanticEntry = {
  slug?: string;
  [key: string]: unknown;
};

// ---------------------------------------------------------------------------
// Index semantic by slug (support array *atau* object map)
// ---------------------------------------------------------------------------

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const rawSemantic: any = roleSemanticData;

const semanticBySlug: Record<string, RoleSemanticEntry> = (() => {
  // Case 1: Array of entries [{ slug, ... }, ...]
  if (Array.isArray(rawSemantic)) {
    const map: Record<string, RoleSemanticEntry> = {};
    for (const entry of rawSemantic as RoleSemanticEntry[]) {
      const slug = entry.slug;
      if (typeof slug === "string" && slug.length > 0) {
        map[slug] = entry;
      }
    }
    return map;
  }

  // Case 2: Object keyed by slug: { "frontend-developer": { ... }, ... }
  if (rawSemantic && typeof rawSemantic === "object") {
    const map: Record<string, RoleSemanticEntry> = {};
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    for (const [slug, value] of Object.entries(rawSemantic as Record<string, any>)) {
      if (typeof slug === "string") {
        if (value && typeof value === "object") {
          map[slug] = { slug, ...(value as object) };
        }
      }
    }
    return map;
  }

  // Fallback: kosong
  return {};
})();

// ---------------------------------------------------------------------------
// Helpers kecil
// ---------------------------------------------------------------------------

function truncateToLength(input: string, maxLength: number): string {
  if (input.length <= maxLength) return input;
  const sliced = input.slice(0, maxLength);
  const lastSpace = sliced.lastIndexOf(" ");
  return (lastSpace > 0 ? sliced.slice(0, lastSpace) : sliced).trim() + "…";
}

function ensureSentence(input: string): string {
  const trimmed = input.trim();
  if (!trimmed) return trimmed;
  if (/[.!?]$/.test(trimmed)) return trimmed;
  return trimmed + ".";
}

// ---------------------------------------------------------------------------
// 1) Ambil semantic untuk slug
// ---------------------------------------------------------------------------

export function getRoleSemantic(slug: string): RoleSemanticEntry | null {
  if (!slug) return null;
  return semanticBySlug[slug] ?? null;
}

// ---------------------------------------------------------------------------
// 2) Build TITLE
// ---------------------------------------------------------------------------

export function buildRoleTitle(role: RoleConfig): string {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const base = role.title ?? (role as any).seoTitle ?? role.slug;
  return `Remote ${base} Jobs – WorkAnywhere.pro`;
}

// ---------------------------------------------------------------------------
// 2.5) Extract skills/tech stack dari RoleConfig
// ---------------------------------------------------------------------------

// Coba ambil skill / tech stack dari berbagai kemungkinan field di RoleConfig
function extractRoleSkills(role: RoleConfig): string[] {
  const candidates: unknown[] = [];

  const maybeKeys = [
    "keySkills",
    "skills",
    "techStack",
    "primarySkills",
    "tags",
  ];

  for (const key of maybeKeys) {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const value = (role as any)[key];
    if (Array.isArray(value)) {
      candidates.push(...value);
    }
  }

  // Cek juga defaultFilters.keywords (field utama di RoleConfig v1)
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const defaultFilters = (role as any).defaultFilters;
  if (defaultFilters && Array.isArray(defaultFilters.keywords)) {
    candidates.push(...defaultFilters.keywords);
  }

  // Filter hanya string, buang duplikasi, trim
  const skills = Array.from(
    new Set(
      candidates
        .filter((v) => typeof v === "string")
        .map((v) => (v as string).trim())
        .filter(Boolean)
    )
  );

  return skills;
}

// ---------------------------------------------------------------------------
// 3) Build DESCRIPTION (sekarang bener-bener beda per role)
// ---------------------------------------------------------------------------

export function buildRoleDescription(
  role: RoleConfig,
  semantic?: RoleSemanticEntry | null
): string {
  const title = role.title ?? role.slug;

  // 1) Base dari semantic.shortSummary kalau ada
  let base: string | null = null;

  if (semantic && typeof semantic.shortSummary === "string") {
    base = semantic.shortSummary.trim();
  }

  // Kalau shortSummary gak ada / kosong → base default
  if (!base) {
    base = `${title} remote jobs from vetted global companies.`;
  }

  // 2) Tambahkan konteks skill/stack biar beda per role
  const skills = extractRoleSkills(role);
  let skillsSnippet = "";

  if (skills.length > 0) {
    const topSkills = skills.slice(0, 3).join(", ");
    skillsSnippet = `${title} roles often work with ${topSkills}.`;
  }

  // 3) Susun final description
  // Tidak lagi pakai marketContext generic yang sama untuk semua role
  const parts = [base, skillsSnippet].filter(Boolean);

  const combined = parts.join(" ");
  const sentence = ensureSentence(combined);

  return truncateToLength(sentence, 160);
}

// ---------------------------------------------------------------------------
// 4) Build FULL metadata object untuk generateMetadata()
// ---------------------------------------------------------------------------

export function buildRoleMetadata(slug: string) {
  const role = getRoleConfig(slug);

  if (!role) {
    const fallbackTitle = "Remote Jobs – WorkAnywhere.pro";
    const fallbackDescription =
      "Discover curated remote jobs from vetted global companies on WorkAnywhere.pro.";

    return {
      title: fallbackTitle,
      description: fallbackDescription,
      openGraph: {
        title: fallbackTitle,
        description: fallbackDescription,
      },
      twitter: {
        title: fallbackTitle,
        description: fallbackDescription,
      },
    };
  }

  const semantic = getRoleSemantic(slug);

  // Kalau mau debug:
  // console.log("Metadata semantic debug", { slug, semantic });

  const title = buildRoleTitle(role);
  const description = buildRoleDescription(role, semantic);

  return {
    title,
    description,
    openGraph: {
      title,
      description,
    },
    twitter: {
      title,
      description,
    },
  };
}
