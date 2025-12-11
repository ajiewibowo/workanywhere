// lib/sandbox/programmatic/seed-data-analyst-pathways.ts

import { supabaseAdmin } from "@/lib/supabase/admin";

async function main() {
  const slug = "data-analyst";

  const { data, error } = await supabaseAdmin
    .from("role_enriched")
    .select("slug")
    .eq("slug", slug)
    .maybeSingle();

  if (error) {
    console.error("[SEED_DATA_ANALYST_PATHWAYS][ERROR_SELECT]", error);
    process.exitCode = 1;
    return;
  }

  if (!data) {
    console.warn("[SEED_DATA_ANALYST_PATHWAYS][MISSING_ROW]", { slug });
    return;
  }

  const pathways = [
    { slug: "data-scientist", label: "Data Scientist", score: 0.85 },
    { slug: "data-engineer", label: "Data Engineer", score: 0.8 },
    { slug: "analytics-engineer", label: "Analytics Engineer", score: 0.75 },
    { slug: "business-analyst", label: "Business Analyst", score: 0.7 },
  ];

  const { error: updateError } = await supabaseAdmin
    .from("role_enriched")
    .update({ pathways })
    .eq("slug", slug);

  if (updateError) {
    console.error("[SEED_DATA_ANALYST_PATHWAYS][ERROR_UPDATE]", updateError);
    process.exitCode = 1;
    return;
  }

  console.log("[SEED_DATA_ANALYST_PATHWAYS][DONE]", { slug, pathwaysCount: pathways.length });
}

main().catch((err) => {
  console.error("[SEED_DATA_ANALYST_PATHWAYS][UNCAUGHT]", err);
  process.exitCode = 1;
});

// Cara menjalankan:
// pnpm tsx lib/sandbox/programmatic/seed-data-analyst-pathways.ts
//
// QA cepat:
// - Pastikan tidak ada error di terminal.
// - Cek di Supabase: role_enriched.slug = 'data-analyst' sekarang punya field pathways.
// - Buka http://localhost:3000/remote-jobs/data-analyst dan pastikan related roles tampil lebih relevan.
