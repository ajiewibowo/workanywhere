// lib/programmatic/semantic/role-semantic-generator.ts

/**
 * Role Semantic Generator v2
 *
 * Fungsi:
 * - generate semantic data untuk 1 role (single mode)
 * - generate semantic untuk banyak role (batch mode)
 * - idempotent (overwrite data lama dengan versi baru)
 *
 * Catatan:
 * - File ini BELUM mengelola related roles / knowledge graph.
 * - Embedding dipanggil via helper stub generateRoleEmbedding (bisa di-wire ke client yang sudah ada).
 */

import {
  RoleSemanticData,
  RoleSemanticStatus,
  createEmptySemanticFromRoleConfig,
} from "@/lib/programmatic/semantic/role-semantic-schema";
import {
  getRoleSemantic,
  upsertRoleSemantic,
  getSemanticStatusForRoles,
} from "@/lib/programmatic/semantic/role-semantic-store";
import {
  getAllRoles,
  getRoleConfig,
} from "@/lib/programmatic/role-factory/RoleFactory";

export interface GenerateRoleSemanticOptions {
  /**
   * Jika true → regenerate walaupun semantic sudah ada.
   * Default: false (hanya generate jika belum ada).
   */
  force?: boolean;

  /**
   * Jika true → boleh memakai enrichment (LLM dsb.) kalau nanti dihubungkan.
   * Saat ini hanya placeholder.
   */
  enrich?: boolean;
}

export interface GenerateSemanticBatchOptions {
  slugs?: string[];
  all?: boolean;
  force?: boolean;
  enrich?: boolean;
}

/**
 * Placeholder untuk embedding generator.
 * TODO: hubungkan ke embedding client Phase 3 kalau sudah jelas path-nya.
 */
async function generateRoleEmbedding(
  slug: string,
  _semantic: RoleSemanticData,
): Promise<void> {
  // Placeholder no-op agar tidak memecahkan build.
  // Implementasi nyata bisa:
  // - panggil embedding client
  // - simpan vector ke store/vector db terpisah
  console.log(`[SemanticGenerator] (stub) generate embedding for "${slug}"`);
}

/**
 * Generator untuk 1 role.
 * - baca ProgrammaticRoleConfig via RoleFactory
 * - buat / update semantic
 * - panggil embedding stub
 */
export async function generateRoleSemantic(
  slug: string,
  options: GenerateRoleSemanticOptions = {},
): Promise<RoleSemanticData | null> {
  const normalized = slug.trim().toLowerCase();
  const roleConfig = getRoleConfig(normalized);

  if (!roleConfig) {
    console.warn(
      `[SemanticGenerator] Role not found in RoleFactory for slug "${slug}"`,
    );
    return null;
  }

  const existing = getRoleSemantic(roleConfig.slug);

  if (existing && !options.force) {
    console.log(
      `[SemanticGenerator] Semantic already exists for "${roleConfig.slug}", skip (use force:true to regenerate).`,
    );
    return existing;
  }

  // Seed basic semantic from role config
  let semantic = createEmptySemanticFromRoleConfig(roleConfig, {
    source: "seed-from-config",
    confidence: "low",
  });

  // Enrichment ringan berbasis config (tanpa LLM dulu)
  const readableCategory = roleConfig.category.replace("-", " ");

  const defaultSummary = `${roleConfig.title} roles focusing on ${readableCategory} work in remote-first teams.`;

  semantic = {
    ...semantic,
    shortSummary: semantic.shortSummary || defaultSummary,
    coreSkills: semantic.coreSkills.length
      ? semantic.coreSkills
      : roleConfig.defaultFilters?.keywords ?? [],
    keywords: [
      ...new Set([
        ...(semantic.keywords ?? []),
        ...(roleConfig.defaultFilters?.keywords ?? []),
        `${roleConfig.title} remote jobs`,
        `${roleConfig.title} roles`,
      ]),
    ],
    searchIntents:
      semantic.searchIntents.length > 0
        ? semantic.searchIntents
        : [
            `remote ${roleConfig.title.toLowerCase()} jobs`,
            `${roleConfig.title.toLowerCase()} remote roles`,
            `work from home ${roleConfig.title.toLowerCase()} jobs`,
          ],
    marketContext:
      semantic.marketContext ??
      `Remote ${roleConfig.title} roles are in demand across global companies, especially for teams building modern ${readableCategory} systems.`,
    meta: {
      ...semantic.meta,
      source: options.enrich ? "llm-generated" : "seed-from-config",
      confidence: options.enrich ? "medium" : "low",
      lastUpdated: new Date().toISOString(),
    },
  };

  // Simpan ke store (idempotent)
  upsertRoleSemantic(semantic);

  // Generate embedding (stub-safe)
  await generateRoleEmbedding(roleConfig.slug, semantic);

  console.log(
    `[SemanticGenerator] Generated semantic for "${roleConfig.slug}" (force=${Boolean(options.force)}, enrich=${Boolean(options.enrich)})`,
  );

  return semantic;
}

/**
 * Batch generator untuk banyak role.
 */
export async function generateSemanticBatch(
  options: GenerateSemanticBatchOptions = {},
): Promise<{
  processed: string[];
  skipped: string[];
  failed: { slug: string; reason: string }[];
}> {
  const { slugs, all, force, enrich } = options;

  let targetSlugs: string[] = [];

  if (all) {
    targetSlugs = getAllRoles().map((r) => r.slug);
  } else if (slugs && slugs.length > 0) {
    targetSlugs = slugs.map((s) => s.trim().toLowerCase());
  } else {
    console.warn(
      "[SemanticGenerator] No slugs provided and all=false. Nothing to do.",
    );
    return { processed: [], skipped: [], failed: [] };
  }

  const statuses = getSemanticStatusForRoles();
  const statusMap = new Map<string, RoleSemanticStatus>();
  for (const s of statuses) statusMap.set(s.slug, s);

  const processed: string[] = [];
  const skipped: string[] = [];
  const failed: { slug: string; reason: string }[] = [];

  for (const slug of targetSlugs) {
    const roleConfig = getRoleConfig(slug);

    if (!roleConfig) {
      failed.push({
        slug,
        reason: "Role not found in RoleFactory",
      });
      continue;
    }

    const stat = statusMap.get(roleConfig.slug);

    if (stat?.hasSemantic && !force) {
      skipped.push(roleConfig.slug);
      continue;
    }

    try {
      await generateRoleSemantic(roleConfig.slug, { force, enrich });
      processed.push(roleConfig.slug);
    } catch (err) {
      console.error(
        `[SemanticGenerator] Failed to generate semantic for "${roleConfig.slug}"`,
        err,
      );
      failed.push({
        slug: roleConfig.slug,
        reason: err instanceof Error ? err.message : "Unknown error",
      });
    }
  }

  console.log(
    `[SemanticGenerator] Batch complete. processed=${processed.length}, skipped=${skipped.length}, failed=${failed.length}`,
  );

  return { processed, skipped, failed };
}
