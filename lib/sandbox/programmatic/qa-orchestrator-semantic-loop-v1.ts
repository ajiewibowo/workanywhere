// lib/sandbox/programmatic/qa-orchestrator-semantic-loop-v1.ts
// QA Script Skeleton — Phase 27: Multi-Pass Rewrite Loop v1
//
// Tujuan:
// - Menjalankan runSemanticRewriteLoop untuk beberapa role slug
// - Print score, growthRatio, decision per pass
// - Ngebandingin sebelum/sesudah secara angka (bukan diff text)
//
// Catatan:
// - File ini sandbox-only, tidak dipakai di runtime production.
// - Cocok dijalankan via tsx / node di lingkungan dev.

import { runSemanticRewriteLoop } from "@/lib/programmatic/agent/orchestrator/orchestrator-semantic-loop-v1";
import { loadProgrammaticRoleDraft } from "@/lib/programmatic/data/load-programmatic-role-draft";
import { evaluateRewrite } from "@/lib/programmatic/agent/evaluator";

type QaSample = {
  slug: string;
};

const QA_SAMPLES: QaSample[] = [
  { slug: "remote-software-engineer" },
  { slug: "remote-product-manager" },
  { slug: "remote-ui-ux-designer" },
  // Tambah slug lain kalau perlu
];

export interface QaLoopResultSummary {
  slug: string;
  originalScore: number;
  finalScore: number;
  scoreGain: number;
  finalDecision: string;
  passCount: number;
  growthRatio: number;
}

/**
 * Helper untuk nge-print hasil QA ke console (dev-only)
 */
function logQaResult(summary: QaLoopResultSummary) {
  const gainLabel =
    summary.scoreGain >= 0
      ? `+${summary.scoreGain.toFixed(2)}`
      : summary.scoreGain.toFixed(2);

  console.log(
    `[${summary.slug}] ` +
      `score: ${summary.originalScore.toFixed(2)} → ${summary.finalScore.toFixed(2)} (${gainLabel}), ` +
      `passes: ${summary.passCount}, ` +
      `decision: ${summary.finalDecision}, ` +
      `growth: ${summary.growthRatio.toFixed(2)}x`
  );
}

/**
 * Menjalankan QA loop untuk satu slug
 */
export async function runSemanticLoopQaForSlug(
  slug: string
): Promise<QaLoopResultSummary> {
  // 1) Load draft + context dari helper
  const { markdown: originalDraft, context, baselineEvaluation } =
    await loadProgrammaticRoleDraft(slug);

  // Get original score from baseline or evaluate
  let originalScore = baselineEvaluation?.overall_score ?? 0;
  if (originalScore === 0) {
    // Evaluate original draft to get baseline score
    try {
      const baselineEval = await evaluateRewrite(originalDraft, originalDraft);
      originalScore = baselineEval?.overall_score ?? 0;
    } catch {
      // Ignore errors, use 0 as baseline
    }
  }

  // 2) Jalankan loop
  const loopResult = await runSemanticRewriteLoop(originalDraft, context, {
    maxPasses: 3,
    debug: true,
    useRealModel: false, // Set to true untuk use real OpenAI API
  });

  const finalPass = loopResult.passes[loopResult.passes.length - 1];

  const finalScore = finalPass?.score ?? originalScore;
  const finalDecision = loopResult.finalDecision ?? finalPass?.decision ?? "REVIEW";
  const passCount = loopResult.passes.length;
  const growthRatio = finalPass?.growthRatio ?? 1.0;

  const summary: QaLoopResultSummary = {
    slug,
    originalScore,
    finalScore,
    scoreGain: finalScore - originalScore,
    finalDecision,
    passCount,
    growthRatio,
  };

  logQaResult(summary);

  // Print detailed pass info
  console.log(`\n  Passes detail:`);
  for (const pass of loopResult.passes) {
    console.log(
      `    Pass ${pass.pass}: score=${pass.score.toFixed(2)}, ` +
        `growth=${pass.growthRatio.toFixed(2)}x, ` +
        `decision=${pass.decision}, ` +
        `missing=${pass.missingSections.length} sections`
    );
  }

  return summary;
}

/**
 * Menjalankan QA untuk beberapa slug sample.
 * Dipakai sebagai entrypoint kalau file ini dijalankan via tsx/node.
 */
export async function runSemanticLoopQaBatch(): Promise<void> {
  console.log("=== QA: Semantic Rewrite Loop v1 (Phase 27) ===");
  const results: QaLoopResultSummary[] = [];

  for (const sample of QA_SAMPLES) {
    try {
      const summary = await runSemanticLoopQaForSlug(sample.slug);
      results.push(summary);
    } catch (err) {
      console.error(`[${sample.slug}] QA ERROR:`, err);
    }
  }

  // Ringkasan akhir (opsional)
  const avgGain =
    results.length > 0
      ? results.reduce((sum, r) => sum + r.scoreGain, 0) / results.length
      : 0;

  console.log(
    `\n=== QA SUMMARY ===\n` +
      `Total roles: ${results.length}\n` +
      `Avg score gain: ${avgGain.toFixed(2)}\n`
  );
}

// Optional: auto-run jika dipanggil langsung via tsx
// (Bisa lo matiin kalau ga mau auto-run)
if (require.main === module) {
  // eslint-disable-next-line no-void
  void runSemanticLoopQaBatch().catch((err) => {
    console.error("QA loop failed:", err);
    process.exitCode = 1;
  });
}

