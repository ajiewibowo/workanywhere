import * as dotenv from "dotenv";
import { createClient } from "@supabase/supabase-js";
import { ROLES } from "../data/roles.config";

dotenv.config({ path: ".env.local" });

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!SUPABASE_URL || !SERVICE_ROLE_KEY) {
  console.error("[ENV ERROR] Missing Supabase env vars");
  process.exit(1);
}

const supabase = createClient(SUPABASE_URL, SERVICE_ROLE_KEY);

const defaultEnriched = {
  faq: [],
  pathways: [],
  market_signals: [],
  skill_insights: null,
  long_form: null,
};

async function main() {
  console.log("[INIT_DEFAULT_ROLE_ENRICHED] Starting…");

  for (const role of ROLES) {
    const slug = role.slug;

    const { data: existing, error: checkError } = await supabase
      .from("role_enriched")
      .select("slug")
      .eq("slug", slug)
      .maybeSingle();

    if (checkError) {
      console.warn("[CHECK_ERROR]", slug, checkError.message);
      continue;
    }

    if (existing) {
      console.log(`[SKIP] Already enriched: ${slug}`);
      continue;
    }

    const { error: insertError } = await supabase
      .from("role_enriched")
      .insert({ slug, ...defaultEnriched });

    if (insertError) {
      console.error("[INSERT_ERROR]", slug, insertError.message);
      continue;
    }

    console.log(`[CREATE] Default enrichment for: ${slug}`);
  }

  console.log("[INIT_DEFAULT_ROLE_ENRICHED] DONE.");
}

main().catch((err) => console.error("[FATAL]", err));
