/**
 * Auto-generate enriched SEO content for all roles.
 * Phase 30 – Programmatic SEO Content Engine
 */

import dotenv from "dotenv";
dotenv.config({ path: ".env.local" });
import { createClient } from "@supabase/supabase-js";

import { ROLES } from "../data/roles.config";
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

    console.log(`\n[PROCESS] ${slug}`);

    const metrics = await loadMetrics(slug);

    if (!metrics) {
      console.warn("[SKIP] No metrics found for:", slug);
      continue;
    }

    // --- Generate content blocks ---
    const faq = generateFaq(role, metrics);
    const market_signals = generateMarketSignals(metrics);
    const skill_insights = generateSkillInsights(metrics);
    const long_form = generateLongForm(role, metrics);
    const pathways = generatePathways(role, metrics);

    // --- Build slots object (mirrors what UI expects) ---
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

    // --- Write to DB ---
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
    }
  }

  console.log("\n[INIT_ROLE_ENRICHED_CONTENT] DONE.");
}

main();
