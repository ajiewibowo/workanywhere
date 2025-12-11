// lib/programmatic/role/upsertBaselineEnriched.ts
// Script untuk upsert baseline enriched content ke role_enriched table

import { supabaseAdmin } from "@/lib/supabase/admin";
import fs from "fs";
import path from "path";

const ENRICHED_DATA_DIR = path.join(process.cwd(), "lib/programmatic/data/role-enriched");

export async function upsertBaselineEnriched(slug: string) {
  const jsonPath = path.join(ENRICHED_DATA_DIR, `${slug}.json`);

  if (!fs.existsSync(jsonPath)) {
    console.error(`[ERROR] File not found: ${jsonPath}`);
    return { status: "ERROR", slug };
  }

  const rawData = JSON.parse(fs.readFileSync(jsonPath, "utf-8"));

  // Map JSON structure ke DB schema (actual columns)
  const payload = {
    slug,
    summary: rawData.overview || "",
    hero: null,
    pathways: [],
    skill_insights: rawData.skills_cluster?.hard_skills || [],
    market_signals: rawData.market_signals || [],
    slots: {
      quickfacts: rawData.quickfacts || [],
      salary: rawData.salary_baseline || {},
    },
    family: slug.includes("engineer") ? "engineering" : slug.includes("manager") ? "product" : "data",
    updated_at: new Date().toISOString(),
  };

  const { data, error } = await supabaseAdmin
    .from("role_enriched")
    .upsert(payload, { onConflict: "slug" })
    .select()
    .single();

  if (error) {
    console.error(`[ERROR] Failed to upsert ${slug}:`, error);
    return { status: "ERROR", slug, error };
  }

  console.log(`[SUCCESS] Upserted ${slug}`, data);
  return { status: "OK", slug, data };
}

// CLI runner
async function main() {
  const roles = ["software-engineer", "product-manager", "data-analyst"];

  for (const slug of roles) {
    await upsertBaselineEnriched(slug);
  }

  console.log("\n✅ All baseline enriched data upserted!");
}

if (require.main === module) {
  main().catch(console.error);
}
