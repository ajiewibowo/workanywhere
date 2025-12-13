#!/usr/bin/env tsx
/**
 * Batch enrichment script for ALL canonical roles (50 roles)
 * 
 * This script:
 * 1. Processes all roles from CANONICAL_ROLE_SLUG_SET
 * 2. Enriches hero + summary via LLM
 * 3. Handles placeholder summaries (forces regeneration)
 * 
 * Usage: pnpm tsx cli/enrich-canonical-roles.ts
 * 
 * IDEMPOTENT: Safe to run multiple times - will skip roles that already have real content
 */

import dotenv from "dotenv";

// Load .env.local BEFORE any imports that depend on env vars
// Use process.cwd() which points to project root when running via tsx
dotenv.config({ path: ".env.local" });
dotenv.config({ path: ".env" }); // Fallback to .env if exists

// Import non-env-dependent modules first
import { CANONICAL_ROLE_SLUG_SET } from "@/lib/programmatic/data/roles.config";

const PLACEHOLDER_PATTERN = /overview for .+ is being prepared/i;

/**
 * Check if summary contains placeholder text
 */
function hasPlaceholderSummary(summary: string | null | undefined): boolean {
  if (!summary) return true;
  return PLACEHOLDER_PATTERN.test(summary);
}

/**
 * Enrich a single canonical role, handling placeholder summaries
 */
async function enrichCanonicalRole(slug: string): Promise<{ enriched: boolean; skipped: boolean; error?: string }> {
  try {
    // Dynamic imports to ensure dotenv loads first
    const { supabaseAdmin } = await import("@/lib/supabase/admin");
    const { generateHeroCopy } = await import("@/lib/programmatic/enrichment/generate-hero-copy");
    const { saveHeroEnriched } = await import("@/lib/programmatic/enrichment/save-hero");

    // Check existing data
    const { data: existing } = await supabaseAdmin
      .from("role_enriched")
      .select("hero, summary")
      .eq("slug", slug)
      .maybeSingle();

    // If hero exists AND summary doesn't have placeholder, skip
    if (existing?.hero && !hasPlaceholderSummary(existing.summary)) {
      console.log(`[SKIP] ${slug} — already enriched`);
      return { enriched: false, skipped: true };
    }

    // If summary has placeholder, force regeneration even if hero exists
    if (hasPlaceholderSummary(existing?.summary)) {
      console.log(`[FORCE] ${slug} — placeholder summary detected, regenerating...`);
    } else {
      console.log(`[ENRICH] ${slug} — generating hero + summary...`);
    }

    // Generate hero + summary via LLM
    const { hero, summary } = await generateHeroCopy(slug);

    if (!hero) {
      console.warn(`[WARN] ${slug} — no hero content generated`);
      return { enriched: false, skipped: false, error: "No hero generated" };
    }

    // Save to DB - need to force save if placeholder exists
    // saveHeroEnriched checks for hero, so we need to upsert directly if placeholder
    if (hasPlaceholderSummary(existing?.summary)) {
      // Force overwrite placeholder summary
      const { error } = await supabaseAdmin
        .from("role_enriched")
        .upsert(
          {
            slug,
            hero,
            summary: summary ?? null,
            updated_at: new Date().toISOString(),
          },
          { onConflict: "slug" }
        );
      
      if (error) {
        throw new Error(`Failed to save: ${error.message}`);
      }
    } else {
      // Use normal save function (idempotent)
      await saveHeroEnriched(slug, hero, summary ?? undefined);
    }

    console.log(`[✓] ${slug} — enriched successfully`);
    return { enriched: true, skipped: false };
  } catch (error) {
    const errorMsg = error instanceof Error ? error.message : "Unknown error";
    console.error(`[ERROR] ${slug} — ${errorMsg}`);
    return { enriched: false, skipped: false, error: errorMsg };
  }
}

async function main() {
  const canonicalSlugs = Array.from(CANONICAL_ROLE_SLUG_SET).sort();
  
  console.log(`\n${"=".repeat(60)}`);
  console.log(`Enriching ${canonicalSlugs.length} Canonical Roles`);
  console.log(`${"=".repeat(60)}\n`);

  let enriched = 0;
  let skipped = 0;
  let errors = 0;

  for (let i = 0; i < canonicalSlugs.length; i++) {
    const slug = canonicalSlugs[i];
    console.log(`\n[${i + 1}/${canonicalSlugs.length}] Processing: ${slug}`);

    const result = await enrichCanonicalRole(slug);

    if (result.error) {
      errors++;
    } else if (result.skipped) {
      skipped++;
    } else if (result.enriched) {
      enriched++;
    }

    // Rate limiting - wait 1 second between API calls to avoid hitting OpenAI limits
    if (i < canonicalSlugs.length - 1) {
      await new Promise(resolve => setTimeout(resolve, 1000));
    }
  }

  console.log(`\n${"=".repeat(60)}`);
  console.log(`Enrichment Complete!`);
  console.log(`${"=".repeat(60)}`);
  console.log(`  Total roles: ${canonicalSlugs.length}`);
  console.log(`  ✓ Enriched: ${enriched}`);
  console.log(`  ⊘ Skipped: ${skipped}`);
  console.log(`  ✗ Errors: ${errors}`);
  console.log(`${"=".repeat(60)}\n`);
}

main().catch((error) => {
  console.error("\n[FATAL ERROR]", error);
  process.exit(1);
});

