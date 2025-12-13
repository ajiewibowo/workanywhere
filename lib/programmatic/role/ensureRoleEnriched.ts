// lib/programmatic/role/ensureRoleEnriched.ts

import { supabaseAdmin } from "@/lib/supabase/admin";

/**
 * Map DB row to validator-expected structure
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function mapDBRowToEnriched(row: any) {
  if (!row) return null;

  const salaryData = row.slots?.salary;
  const salary = salaryData
    ? {
        min: salaryData.usd_min || null,
        max: salaryData.usd_max || null,
      }
    : null;

  return {
    ...row,
    overview: row.summary || row.hero || "",
    skills: row.skill_insights || [],
    signals: row.market_signals || [],
    quickfacts: row.slots || { family: row.family },
    salary,
  };
}

export async function ensureRoleEnriched(slug: string) {
  // 1. Check existing
  const { data: existing } = await supabaseAdmin
    .from("role_enriched")
    .select("*")
    .eq("slug", slug)
    .maybeSingle();

  if (existing) {
    return mapDBRowToEnriched(existing);
  }

  // 2. Auto-seed minimal structure
  const seedPayload = {
    slug,
    summary: `Overview for ${slug} is being prepared.`,
    hero: null,
    pathways: [],
    skill_insights: [],
    market_signals: [],
    slots: {},
    family: null,
  };

  const { data: inserted } = await supabaseAdmin
    .from("role_enriched")
    .insert(seedPayload)
    .select()
    .single();

  // 3. If insert failed, return minimal structure anyway (for canonical roles)
  if (!inserted) {
    return mapDBRowToEnriched(seedPayload);
  }

  return mapDBRowToEnriched(inserted);
}
