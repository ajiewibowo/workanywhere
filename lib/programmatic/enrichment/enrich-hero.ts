// lib/programmatic/enrichment/enrich-hero.ts

import { saveHeroEnriched } from "./save-hero";
import { generateHeroCopy } from "./generate-hero-copy";
import { supabaseAdmin } from "@/lib/supabase/admin";

/**
 * Enrich hero copy for a role if not already enriched.
 * This function is idempotent - safe to run multiple times.
 */
export async function enrichHeroIfNeeded(slug: string) {
  console.log(`[ENRICH_HERO] Checking ${slug}`);

  // 1) Quick check if already enriched
  const { data: existing } = await supabaseAdmin
    .from("role_enriched")
    .select("hero")
    .eq("slug", slug)
    .maybeSingle();

  if (existing?.hero) {
    console.log(`[ENRICH_HERO] Skip — already enriched for ${slug}`);
    return;
  }

  // 2) Generate hero via LLM
  const { hero, summary } = await generateHeroCopy(slug);

  if (!hero) {
    console.warn(`[ENRICH_HERO] No hero content generated for ${slug}`);
    return;
  }

  // 3) Save to DB
  await saveHeroEnriched(slug, hero, summary ?? undefined);
}
