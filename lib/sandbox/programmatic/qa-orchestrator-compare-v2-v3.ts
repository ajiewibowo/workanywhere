// lib/sandbox/programmatic/qa-orchestrator-compare-v2-v3.ts
// QA CLI v2 — Compare Orchestrator v3 (rewrite v2) vs Orchestrator Semantic v3 (rewrite v3)
// Jalankan dengan:
// pnpm tsx lib/sandbox/programmatic/qa-orchestrator-compare-v2-v3.ts

import { runRewriteOrchestration } from "@/lib/programmatic/agent/orchestrator/orchestrator-v3";
import { runSemanticOrchestration } from "@/lib/programmatic/agent/orchestrator/orchestrator-semantic-v3";

type CompareRow = {
  slug: string;
  oldScore: number | null;
  newScore: number | null;
  oldDecision: string | null;
  newDecision: string | null;
  oldLength: number;
  newLength: number;
};

// Helper kecil buat aman-aman ambil decision dari object apapun
function extractDecisionFromResult(result: any): string | null {
  if (!result) return null;

  // Kalau bentuknya { decision: "AUTO_PUBLISH" }
  if (typeof result.decision === "string") return result.decision;

  // Kalau bentuknya { reasoner: { decision: "AUTO_PUBLISH" } }
  if (result.reasoner && typeof result.reasoner.decision === "string") {
    return result.reasoner.decision;
  }

  // Kalau langsung string
  if (typeof result.reasoner === "string") return result.reasoner;
  if (typeof result === "string") return result;

  return null;
}

// Toggle: mock vs real model
const USE_REAL_MODEL =
  process.env.SEMANTIC_REAL === "1" || process.env.SEMANTIC_REAL === "true";

async function run() {
  console.log("Semantic Orchestrator mode:", USE_REAL_MODEL ? "REAL MODEL" : "MOCK");

  const slugs = [
    "remote-software-engineer",
    "remote-product-manager",
    "remote-ui-ux-designer",
  ];

  const rows: CompareRow[] = [];

  for (const slug of slugs) {
    console.log(`\n▶ Running comparison for slug: ${slug}`);

    const sourceContent = buildSampleSourceContent(slug);

    // --- Orchestrator lama (rewrite v2) ---
    const oldResult = await runRewriteOrchestration({
      slug,
      sourceContent,
    });

    const oldScore = oldResult.evaluation?.overall_score ?? null;
    const oldDecision = extractDecisionFromResult(oldResult);
    const oldLength = (oldResult.enhanced ?? oldResult.draft ?? "").length;

    // --- Orchestrator semantic (rewrite v3) ---
    const newResult = await runSemanticOrchestration({
      slug,
      sourceContent,
      useRealModel: USE_REAL_MODEL,
      enableEditorialInsert: false,
    });

    const newScore = newResult.evaluation?.overall_score ?? null;
    const newDecision = extractDecisionFromResult(newResult);
    const newLength = (newResult.enhanced ?? newResult.draft ?? "").length;

    rows.push({
      slug,
      oldScore,
      newScore,
      oldDecision,
      newDecision,
      oldLength,
      newLength,
    });

    console.log("  Old score / decision:", oldScore, "/", oldDecision);
    console.log("  New score / decision:", newScore, "/", newDecision);
    console.log("  Old length / New length:", oldLength, "/", newLength);
  }

  console.log("\n=== SUMMARY TABLE ===");
  console.table(
    rows.map((r) => ({
      slug: r.slug,
      oldScore: r.oldScore,
      newScore: r.newScore,
      deltaScore:
        r.oldScore != null && r.newScore != null
          ? Number((r.newScore - r.oldScore).toFixed(2))
          : null,
      oldDecision: r.oldDecision,
      newDecision: r.newDecision,
      oldLen: r.oldLength,
      newLen: r.newLength,
      growth:
        r.oldLength > 0
          ? Number((r.newLength / r.oldLength).toFixed(2))
          : null,
    }))
  );

  console.log("\n=== DONE ===");
}

// Simple sample content generator per slug.
// Nanti kalau mau, ganti dengan loader real (misal ambil dari DB / data-loader).
function buildSampleSourceContent(slug: string): string {
  const title = slug
    .replace(/[-_]+/g, " ")
    .replace(/\b\w/g, (m) => m.toUpperCase());

  return `
# ${title}

## Overview
This is a sample overview section for ${title}. It describes the remote nature of the role and collaboration style.

## Responsibilities
- Deliver high-quality work
- Collaborate with remote teams
- Communicate clearly in async channels

## Skills
- Strong communication
- Problem solving
- Experience with remote tools

## FAQ
**Is this role remote?**
Yes, the role is fully remote with flexible hours.
`.trim();
}

run().catch((err) => {
  console.error("QA orchestrator compare v2 vs v3 FAILED:", err);
  process.exit(1);
});
