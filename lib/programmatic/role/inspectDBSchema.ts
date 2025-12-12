// lib/programmatic/role/inspectDBSchema.ts
// Inspect actual schema dari role_enriched table

import { supabaseAdmin } from "@/lib/supabase/admin";

async function inspectDBSchema() {
  const { data, error } = await supabaseAdmin
    .from("role_enriched")
    .select("*")
    .limit(1)
    .maybeSingle();

  if (error) {
    console.error("[ERROR]", error);
    return;
  }

  console.log("[SCHEMA] Columns found:");
  if (data) {
    console.log(Object.keys(data));
    console.log("\n[SAMPLE ROW]", JSON.stringify(data, null, 2));
  } else {
    console.log("No rows found in table");
  }
}

inspectDBSchema().catch(console.error);
