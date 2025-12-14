/**
 * Auto-generate enriched SEO content for all roles.
 * Phase 30 – Programmatic SEO Content Engine
 * 
 * ⚠️ NOTE: This script GENERATES GPT-enriched content (source of truth).
 * This is NOT the slot/template engine that we lock out from role pages.
 * 
 * For canonical role pages:
 * - This script writes GPT content to role_enriched table
 * - Slot/template engine is DISABLED for canonical roles (see load-seo-blocks.ts)
 * - Role pages MUST use GPT content from role_enriched, never template fallback
 */

import dotenv from "dotenv";
dotenv.config({ path: ".env.local" });
import { createClient } from "@supabase/supabase-js";

import { ROLES, CANONICAL_ROLE_SLUG_SET } from "../data/roles.config";
import {
  generateFaq,
  generateMarketSignals,
  generateSkillInsights,
  generateLongForm,
  generatePathways,
} from "./generator";

// --- ENV LOADING ---
if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
  console.error("[FATAL] Missing Supabase env vars.");
  process.exit(1);
}

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

async function ensureBaselineRoleEnrichedRow(slug: string, title: string) {
  // Ensure a baseline row exists in role_enriched for this role
  // This is critical for canonical roles to prevent ingestion skips
  const { data: existing, error: selectError } = await supabase
    .from("role_enriched")
    .select("slug")
    .eq("slug", slug)
    .maybeSingle();

  if (selectError && selectError.code !== "PGRST116") {
    console.error("[BASELINE_CHECK_ERROR]", slug, selectError);
    return false;
  }

  // If row already exists, no action needed
  if (existing) {
    return true;
  }

  // Create baseline row with minimal data
  const { error: insertError } = await supabase.from("role_enriched").insert({
    slug,
    canonical_title: title,
    created_at: new Date().toISOString(),
  });

  if (insertError) {
    console.error("[BASELINE_CREATE_ERROR]", slug, insertError);
    return false;
  }

  console.log(`[BASELINE_CREATED] Created baseline row for: ${slug}`);
  return true;
}

async function loadMetrics(slug: string) {
  const { data, error } = await supabase
    .from("role_enriched")
    .select("*")
    .eq("slug", slug)
    .maybeSingle();

  if (error) {
    console.error("[METRICS_LOAD_ERROR]", slug, error);
    return null;
  }

  return data;
}

async function writeContent(slug: string, content: any) {
  const { error } = await supabase.from("role_enriched").upsert(
    {
      slug,
      ...content,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "slug" }
  );

  if (error) {
    console.error("[UPSERT_ERROR]", slug, error);
    return false;
  }

  return true;
}

async function main() {
  console.log("[INIT_ROLE_ENRICHED_CONTENT] Starting…");

  const allRoles = ROLES; // already flat array of roles

  for (const role of allRoles) {
    const { slug, title } = role;
    const isCanonical = CANONICAL_ROLE_SLUG_SET.has(slug);

    console.log(`\n[PROCESS] ${slug}${isCanonical ? " (CANONICAL)" : ""}`);

    // STEP 1: Ensure baseline row exists BEFORE any metric loading
    // This is critical for canonical roles to prevent ingestion skips
    const baselineCreated = await ensureBaselineRoleEnrichedRow(slug, title);

    if (!baselineCreated) {
      console.error(`[FATAL] Could not ensure baseline row for: ${slug}`);
      if (isCanonical) {
        // Canonical roles MUST have a baseline row - this is a hard error
        throw new Error(`Failed to create baseline row for canonical role: ${slug}`);
      }
      continue;
    }

    // STEP 2: Load metrics (may return null or empty data)
    const metrics = await loadMetrics(slug);

    // STEP 3: CANONICAL RULE - NEVER skip canonical roles
    if (!metrics) {
      if (isCanonical) {
        console.warn(`[CANONICAL_NO_METRICS] No metrics for canonical role ${slug}, but proceeding anyway`);
        // Continue with empty/null metrics - SEO generators should handle this gracefully
      } else {
        console.warn("[SKIP] No metrics found for non-canonical role:", slug);
        continue;
      }
    }

    // STEP 4: Generate SEO content blocks
    const faq = generateFaq(role, metrics);
    const market_signals = generateMarketSignals(metrics);
    const skill_insights = generateSkillInsights(metrics);
    const long_form = generateLongForm(role, metrics);

    // IMPORTANT: DO NOT USE generatePathways() for relatedRoles!
    // relatedRoles is a structural relationship graph.
    // DO NOT generate with AI text or narrative descriptions.
    // Source must be deterministic (mapping / similarity score).
    // Use ensure-related-roles.ts or build-related-roles.ts instead.
    // This pathways field is for CAREER PATH NARRATIVE only (not related roles UI).
    const pathways = generatePathways(role, metrics);

    // STEP 5: Build slots object (mirrors what UI expects)
    const slots = {
      faq,
      marketSignals: market_signals,   // camelCase for safety
      market_signals,                  // keep snake_case too
      skillInsights: skill_insights,
      skill_insights,
      longForm: long_form,
      long_form,
      pathways,
    };

    // STEP 6: Write to DB (UPSERT - updates existing baseline row)
    const success = await writeContent(slug, {
      faq,
      market_signals,
      skill_insights,
      long_form,
      pathways,
      slots, // <-- IMPORTANT
    });

    if (success) {
      console.log(`[WRITE_OK] Updated enriched content for: ${slug}`);
    } else {
      console.error(`[WRITE_FAIL] Could not update: ${slug}`);
      if (isCanonical) {
        throw new Error(`Failed to write content for canonical role: ${slug}`);
      }
    }
  }

  console.log("\n[INIT_ROLE_ENRICHED_CONTENT] DONE.");
}

main();
