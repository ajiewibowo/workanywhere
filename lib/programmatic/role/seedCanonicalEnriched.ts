import { supabaseAdmin } from "@/lib/supabase/admin";
import { CANONICAL_ROLES } from "../data/canonical-roles";

export async function seedCanonicalEnriched() {
  for (const role of CANONICAL_ROLES) {
    await supabaseAdmin.from("role_enriched")
      .upsert({
        slug: role.slug,
        overview: "",
        skills: [],
        salary: null,
        signals: [],
        quickfacts: {},
        updated_at: new Date().toISOString(),
      }, { onConflict: "slug" });

    console.log("[PHASE31_SEED]", role.slug);
  }

  return { status: "OK", count: CANONICAL_ROLES.length };
}
