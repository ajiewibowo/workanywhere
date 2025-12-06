// QA Script for Evaluator v1
// SAFE: only reads from Supabase, no writes.

import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  process.env.WORKER_SUPABASE_URL!,
  process.env.WORKER_SUPABASE_SERVICE_ROLE_KEY!
);

async function run() {
  console.log("=== WA.pro Evaluator QA Tool ===\n");

  const { data, error } = await supabase
    .from("editorial_queue")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(10);

  if (error) {
    console.error("❌ Error loading editorial_queue:", error);
    return;
  }

  if (!data || data.length === 0) {
    console.log("⚠️ No editorial entries found.");
    return;
  }

  for (const entry of data) {
    const reasons: string[] = entry.reasons || [];
    const evalReason = reasons.find(r => r.startsWith("EvalOverall="));
    const evalScore = evalReason ? evalReason.split("=")[1] : "N/A";

    console.log("--------------------------------------------------");
    console.log(`📝 Slug: ${entry.slug}`);
    console.log(`📅 Created: ${entry.created_at}`);
    console.log(`🔒 Safety OK? ${entry.safety_ok ? "YES" : "NO"}`);
    console.log(`🧠 Eval Score: ${evalScore}`);
    console.log("💬 Key Evaluator Reasons:");

    const evalReasons = reasons.filter(r =>
      !r.startsWith("BLOCK") && !r.startsWith("PASS") && !r.startsWith("EvalOverall")
    );

    if (evalReasons.length === 0) {
      console.log("   (no evaluator reasons found)");
    } else {
      for (const r of evalReasons) {
        console.log("   -", r);
      }
    }

    console.log();
  }

  console.log("=== DONE: Evaluator QA Complete ===");
}

run();
