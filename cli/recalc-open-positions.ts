// scripts/recalc-open-positions.ts

import * as dotenv from "dotenv";
dotenv.config({ path: ".env.local" });
import { createClient } from "@supabase/supabase-js";
import { recalcOpenPositions } from "../lib/recalc-open-positions";

export async function runRecalcOpenPositions(): Promise<void> {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl || !serviceKey) {
    const missing = [];
    if (!supabaseUrl) missing.push("NEXT_PUBLIC_SUPABASE_URL");
    if (!serviceKey) missing.push("SUPABASE_SERVICE_ROLE_KEY");
    throw new Error(
      `Missing required environment variables: ${missing.join(", ")}`
    );
  }

  console.log("Using Supabase URL:", supabaseUrl);

  const supabase = createClient(supabaseUrl, serviceKey, {
    auth: { persistSession: false },
  });

  await recalcOpenPositions(supabase);
}

if (require.main === module) {
  runRecalcOpenPositions().catch((error) => {
    console.error("❌ Fatal error:", error);
    process.exit(1);
  });
}
