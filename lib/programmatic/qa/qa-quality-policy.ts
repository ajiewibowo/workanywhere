// QA Script for Quality Policy (Phase 19)
// SAFE: read-only from Supabase, no writes.

import { createClient } from "@supabase/supabase-js";

// === Local copy of EvaluatorResult (for QA only) ===
interface EvaluatorResult {
  semantic_drift_score: number;
  factuality_score: number;
  structure_score: number;
  clarity_score: number;
  overall_score: number;
  confidence: number;
  reasons: string[];
}

// === Local copy of Quality Policy logic (for QA only) ===
const MIN_OVERALL_SCORE = 6.2;
const BANNED_MARKERS = ["repetition-detected"];

interface QualityPolicyResult {
  pass: boolean;
  policyReasons: string[];
}

function runQualityPolicy(
  evaluator: EvaluatorResult,
  reasons: string[]
): QualityPolicyResult {
  const policyReasons: string[] = [];
  let pass = true;

  const overall = Number.isFinite(evaluator.overall_score)
    ? evaluator.overall_score
    : NaN;

  if (!Number.isFinite(overall)) {
    pass = false;
    policyReasons.push("QUALITY_FAIL: missing evaluator overall score");
  } else if (overall < MIN_OVERALL_SCORE) {
    pass = false;
    policyReasons.push(
      `QUALITY_FAIL: overall score too low (${overall.toFixed(
        2
      )} < ${MIN_OVERALL_SCORE})`
    );
  }

  for (const marker of BANNED_MARKERS) {
    if (reasons.some((r) => r.includes(marker))) {
      pass = false;
      policyReasons.push(
        `QUALITY_FAIL: banned marker detected ("${marker}")`
      );
    }
  }

  return { pass, policyReasons };
}

// === Supabase client (same as QA evaluator script) ===
const supabase = createClient(
  process.env.WORKER_SUPABASE_URL!,
  process.env.WORKER_SUPABASE_SERVICE_ROLE_KEY!
);

async function run() {
  console.log("=== WA.pro Quality Policy QA Tool ===\n");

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
    const evalReason = reasons.find((r) => r.startsWith("EvalOverall="));
    const evalScore = evalReason
      ? parseFloat(evalReason.split("=")[1])
      : NaN;

    const evaluator: EvaluatorResult = {
      semantic_drift_score: 5,
      factuality_score: 5,
      structure_score: 5,
      clarity_score: 5,
      overall_score: Number.isFinite(evalScore) ? evalScore : 5,
      confidence: 0.5,
      reasons: [],
    };

    const { pass, policyReasons } = runQualityPolicy(evaluator, reasons);

    console.log("--------------------------------------------------");
    console.log(`📝 Slug: ${entry.slug}`);
    console.log(`📅 Created: ${entry.created_at}`);
    console.log(
      `🧠 EvalOverall: ${
        Number.isFinite(evalScore) ? evalScore.toFixed(2) : "N/A"
      }`
    );
    console.log(`✅ Policy: ${pass ? "PASS" : "FAIL"}`);

    if (!pass) {
      console.log("⚠️ Policy Reasons:");
      for (const r of policyReasons) {
        console.log("   -", r);
      }
    }

    console.log();
  }

  console.log("=== DONE: Quality Policy QA Complete ===");
}

run();
