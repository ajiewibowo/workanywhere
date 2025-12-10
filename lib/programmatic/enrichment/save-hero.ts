// lib/programmatic/enrichment/save-hero.ts

import { supabaseAdmin } from "@/lib/supabase/admin";

export async function saveHeroEnriched(slug: string, hero: string, summary?: string) {
  if (!slug || !hero) {
    console.warn("[SAVE_HERO] Missing slug or hero content");
    return;
  }

  // 1) Cek existing row (idempotent)
  const { data: existing } = await supabaseAdmin
    .from("role_enriched")
    .select("hero")
    .eq("slug", slug)
    .maybeSingle();

  if (existing?.hero) {
    console.log(`[SAVE_HERO] Skip — already exists for ${slug}`);
    return;
  }

  // 2) Insert or update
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
    console.error(`[SAVE_HERO] ERROR for ${slug}`, error);
    return;
  }

  console.log(`[SAVE_HERO] ✓ Saved for ${slug}`);
}
