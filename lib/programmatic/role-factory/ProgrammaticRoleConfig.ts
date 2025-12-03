// lib/programmatic/role-factory/ProgrammaticRoleConfig.ts

/**
 * Schema & helpers for Programmatic Role Config.
 *
 * Tujuan:
 * - Single source of truth untuk struktur role.
 * - Type-safe, mudah di-extend, dan stabil buat scale 100–300 roles.
 * - Dipakai oleh RoleFactory & seluruh programmatic role system.
 */

/**
 * Kategori utama role untuk grouping & navigasi.
 * Tambah kategori baru di sini jika benar-benar perlu.
 */
export type RoleCategory =
  | "software-engineering"
  | "data"
  | "product"
  | "design"
  | "marketing"
  | "growth"
  | "customer-success"
  | "support"
  | "operations"
  | "bizops"
  | "sales"
  | "finance"
  | "ai-ml"
  | "infra"
  | "security"
  | "people-hr"
  | "other";

export const ROLE_CATEGORIES: RoleCategory[] = [
  "software-engineering",
  "data",
  "product",
  "design",
  "marketing",
  "growth",
  "customer-success",
  "support",
  "operations",
  "bizops",
  "sales",
  "finance",
  "ai-ml",
  "infra",
  "security",
  "people-hr",
  "other",
];

/**
 * Prioritas role untuk internal ordering, highlight, dsb.
 */
export type RolePriority = "low" | "medium" | "high";

/**
 * Default filters yang akan dipakai untuk query jobs di role page.
 * Semua optional supaya fleksibel per role.
 */
export interface RoleDefaultFilters {
  /**
   * Seniority utama untuk role ini (bisa dipakai untuk default filter).
   * Contoh: "mid" untuk Frontend Developer mid-level.
   */
  seniority?:
    | "junior"
    | "mid"
    | "senior"
    | "lead"
    | "principal"
    | "manager"
    | "director"
    | "vp"
    | "c-level";

  /**
   * Fokus location untuk role ini.
   * "global" artinya benar-benar tidak dibatasi region.
   */
  location?:
    | "global"
    | "americas"
    | "europe"
    | "asia"
    | "africa"
    | "oceania"
    | "remote-friendly";

  /**
   * Level remote default yang paling sesuai untuk role ini.
   */
  remoteLevel?: "remote-only" | "hybrid" | "onsite-flex";

  /**
   * Keyword tambahan untuk default filter (opsional).
   * Misalnya: ["react", "typescript"].
   */
  keywords?: string[];
}

/**
 * Flags untuk mengatur visibility & eksperimen role.
 */
export interface RoleFlags {
  /**
   * Seberapa penting role ini dalam konteks SEO / bisnis.
   */
  priority?: RolePriority;

  /**
   * Jika true → role ini masih experimental:
   * - Boleh di-serve, tapi bisa di-exclude dari sitemap.
   */
  experimental?: boolean;

  /**
   * Jika true → role ini hidden dari navigasi / listing
   * tapi masih bisa diakses via direct URL (opsional).
   */
  hidden?: boolean;

  /**
   * Jika true → role ini bisa ditandai sebagai "featured" di UI.
   */
  featured?: boolean;
}

/**
 * Programmatic Role Config – single source of truth per role.
 *
 * Semua entry di roles.config.ts harus mengikuti schema ini.
 */
export interface ProgrammaticRoleConfig {
  /**
   * Slug unik untuk role, dipakai di URL:
   * /remote-jobs/[slug]
   *
   * Contoh:
   * - "frontend-developer"
   * - "senior-backend-engineer"
   */
  slug: string;

  /**
   * Title utama untuk role – tampil di hero heading.
   * Contoh:
   * - "Frontend Developer"
   * - "Senior Backend Engineer"
   */
  title: string;

  /**
   * SEO title untuk <title> dan metadata.
   * Jika tidak diisi, bisa di-generate dari title oleh RoleFactory.
   */
  seoTitle?: string;

  /**
   * SEO description untuk meta description.
   * Harus singkat & jelas; bisa diisi manual atau via generator.
   */
  seoDescription?: string;

  /**
   * Canonical URL untuk halaman ini.
   * Disarankan memakai path penuh:
   * - "/remote-jobs/frontend-developer"
   *
   * Jika kosong, RoleFactory boleh mengisi otomatis dari slug.
   */
  canonicalUrl?: string;

  /**
   * Category utama untuk role, dipakai untuk navigasi & clustering.
   */
  category: RoleCategory;

  /**
   * Default filters untuk job query di role page.
   */
  defaultFilters?: RoleDefaultFilters;

  /**
   * Flags untuk priority, experimental, hidden, dsb.
   */
  flags?: RoleFlags;

  /**
   * Optional internal notes (hanya untuk dev, tidak untuk UI).
   * Bisa dipakai untuk catatan seperti:
   * - "High search volume, prioritize content"
   * - "Experimental: check traffic before enabling sitemap"
   */
  internalNotes?: string;
}

/**
 * Hasil validasi role config.
 */
export interface RoleValidationResult {
  ok: boolean;
  errors: string[];
  warnings: string[];
}

/**
 * Helper: normalisasi slug (lowercase, trim, ganti spasi dengan "-").
 * Tidak dipakai otomatis, tapi disediakan kalau mau dipakai di RoleFactory.
 */
export function normalizeRoleSlug(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9\-\/\s]/g, "")
    .replace(/\s+/g, "-");
}

/**
 * Helper: membuat ProgrammaticRoleConfig dengan default yang aman.
 * Bisa dipanggil dari roles.config.ts supaya konsisten.
 */
export function createRoleConfig(
  input: ProgrammaticRoleConfig,
): ProgrammaticRoleConfig {
  const slug = normalizeRoleSlug(input.slug);

  const canonicalUrl =
    input.canonicalUrl && input.canonicalUrl.trim().length > 0
      ? input.canonicalUrl
      : `/remote-jobs/${slug}`;

  const seoTitle =
    input.seoTitle && input.seoTitle.trim().length > 0
      ? input.seoTitle
      : `${input.title} Remote Jobs`;

  const result: ProgrammaticRoleConfig = {
    ...input,
    slug,
    canonicalUrl,
    seoTitle,
  };

  return result;
}

/**
 * Helper: validasi 1 role config.
 * Tidak melempar error; hanya mengembalikan hasil validate.
 */
export function validateRoleConfig(
  config: ProgrammaticRoleConfig,
): RoleValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  if (!config.slug || config.slug.trim().length === 0) {
    errors.push("slug is required");
  } else if (!/^[a-z0-9\-\/]+$/.test(config.slug)) {
    errors.push(
      `slug "${config.slug}" contains invalid characters (allowed: a-z, 0-9, "-", "/")`,
    );
  }

  if (!config.title || config.title.trim().length === 0) {
    errors.push("title is required");
  }

  if (!config.category) {
    errors.push("category is required");
  } else if (!ROLE_CATEGORIES.includes(config.category)) {
    errors.push(`category "${config.category}" is not a valid RoleCategory`);
  }

  if (!config.canonicalUrl || config.canonicalUrl.trim().length === 0) {
    warnings.push(
      `canonicalUrl is empty for slug "${config.slug}" – consider using "/remote-jobs/${config.slug}"`,
    );
  }

  if (!config.seoDescription || config.seoDescription.trim().length < 40) {
    warnings.push(
      `seoDescription is missing or very short for slug "${config.slug}"`,
    );
  }

  const flags = config.flags;
  if (flags?.priority && !["low", "medium", "high"].includes(flags.priority)) {
    warnings.push(
      `flags.priority "${flags.priority}" is not a valid RolePriority`,
    );
  }

  return {
    ok: errors.length === 0,
    errors,
    warnings,
  };
}
