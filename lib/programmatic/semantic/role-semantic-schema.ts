// lib/programmatic/semantic/role-semantic-schema.ts

/**
 * Role Semantic Schema v2
 *
 * Dipakai oleh:
 * - Semantic generator (single + batch)
 * - Semantic store (load/save)
 * - Knowledge graph & related roles engine (Phase 6+)
 *
 * Fokus:
 * - type-safe
 * - cukup kaya untuk SEO & UX
 * - stabil untuk 100–300+ roles
 */

import type { ProgrammaticRoleConfig } from "@/lib/programmatic/role-factory/ProgrammaticRoleConfig";

/**
 * Level kepercayaan data semantic.
 * Bisa dipakai nanti kalau ada kombinasi:
 * - auto generated
 * - human reviewed
 * - imported dari source lain
 */
export type SemanticConfidence = "low" | "medium" | "high";

/**
 * Sumber utama semantic.
 * Membantu debugging kalau nanti ada banyak pipeline.
 */
export type SemanticSource =
  | "seed-from-config" // hasil turunan dari ProgrammaticRoleConfig saja
  | "llm-generated" // dihasilkan AI/LLM
  | "manual-edited" // diedit manual oleh manusia
  | "imported"; // diimport dari sistem lain

/**
 * Data semantic per role.
 */
export interface RoleSemanticData {
  /**
   * slug harus sama dengan ProgrammaticRoleConfig.slug
   */
  slug: string;

  /**
   * Ringkasan singkat peran (1–2 kalimat),
   * dipakai untuk blok overview, meta, dll.
   */
  shortSummary: string;

  /**
   * Skill inti yang paling mewakili role ini.
   * Misalnya: ["React", "TypeScript", "Frontend Architecture"]
   */
  coreSkills: string[];

  /**
   * Keyword yang relevan untuk pencarian & SEO.
   * Boleh overlap dengan coreSkills tapi lebih bebas.
   */
  keywords: string[];

  /**
   * Search intents utama user yang mencari role ini.
   * Contoh:
   * - "remote frontend developer jobs"
   * - "junior frontend jobs no degree"
   */
  searchIntents: string[];

  /**
   * Konteks pasar / market insight singkat.
   * Misalnya: demand, tren, region kuat.
   */
  marketContext?: string;

  /**
   * Catatan internal, tidak dipakai di UI.
   */
  internalNotes?: string;

  /**
   * Metadata teknis semantic.
   */
  meta: {
    source: SemanticSource;
    confidence: SemanticConfidence;

    /**
     * ISO string, kapan semantic terakhir diupdate.
     */
    lastUpdated: string;

    /**
     * Optional versioning kalau nanti schema/engine berubah.
     */
    schemaVersion: number;
  };
}

/**
 * Status ringkas untuk QA/diagnostic page.
 */
export interface RoleSemanticStatus {
  slug: string;
  hasSemantic: boolean;
  lastUpdated?: string;
  source?: SemanticSource;
  confidence?: SemanticConfidence;
}

/**
 * Helper: buat skeleton semantic dari ProgrammaticRoleConfig.
 * Dipakai sebagai seed awal sebelum enrichment.
 */
export function createEmptySemanticFromRoleConfig(
  role: ProgrammaticRoleConfig,
  options?: {
    now?: Date;
    source?: SemanticSource;
    confidence?: SemanticConfidence;
  },
): RoleSemanticData {
  const now = options?.now ?? new Date();
  const source = options?.source ?? "seed-from-config";
  const confidence = options?.confidence ?? "low";

  const baseKeywords: string[] = [];
  const coreSkills: string[] = [];

  if (role.defaultFilters?.keywords?.length) {
    baseKeywords.push(...role.defaultFilters.keywords);
  }

  const shortSummary = `${role.title} remote jobs across global teams.`;

  return {
    slug: role.slug,
    shortSummary,
    coreSkills,
    keywords: baseKeywords,
    searchIntents: [],
    marketContext: undefined,
    internalNotes: undefined,
    meta: {
      source,
      confidence,
      lastUpdated: now.toISOString(),
      schemaVersion: 1,
    },
  };
}
