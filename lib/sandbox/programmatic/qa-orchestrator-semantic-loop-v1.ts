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
import fs from "fs";

type QaSample = {
  slug: string;
};

const QA_SAMPLES: QaSample[] = [
  // Engineering / Data
  { slug: "remote-software-engineer" },
  { slug: "remote-backend-engineer" },
  { slug: "remote-frontend-engineer" },
  { slug: "remote-devops-engineer" },
  { slug: "remote-fullstack-engineer" },
  { slug: "remote-data-analyst" },
  { slug: "remote-data-scientist" },
  { slug: "remote-data-engineer" },

  // Product / Project
  { slug: "remote-product-manager" },
  { slug: "remote-product-owner" },
  { slug: "remote-project-manager" },
  { slug: "remote-business-analyst" },

  // Design / UX
  { slug: "remote-ui-ux-designer" },
  { slug: "remote-graphic-designer" },
  { slug: "remote-ux-researcher" },

  // Marketing / Content
  { slug: "remote-marketing-manager" },
  { slug: "remote-content-writer" },
  { slug: "remote-copywriter" },

  // Sales / CS
  { slug: "remote-sales-representative" },
  { slug: "remote-sales-manager" },
  { slug: "remote-customer-support" },
  { slug: "remote-customer-success-manager" },

  // HR / People / Finance
  { slug: "remote-hr-manager" },
  { slug: "remote-recruiter" },
  { slug: "remote-finance-analyst" },
  { slug: "remote-accountant" },

  // QA / Mobile / Security / Architect
  { slug: "remote-qa-engineer" },
  { slug: "remote-mobile-developer" },
  { slug: "remote-cybersecurity-analyst" },
  { slug: "remote-solutions-architect" },
];

const OUTPUT_DIR = "qa-results";
const OUTPUT_PATH = `${OUTPUT_DIR}/phase27-loop-ext.json`;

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
  const loopResult = await runSemanticRewriteLoop(
    originalDraft,
    {
      ...context,
      slug,
      evaluation: baselineEvaluation,
    },
    {
      debug: true,
      maxPasses: 3,
      minPasses: 2, // QA mode: paksa minimal 2 pass untuk lihat efek multi-pass
      useRealModel: false, // set true kalau mau pakai OpenAI real model
    }
  );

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

  // Print detailed pass info (deterministic format)
  console.log(`\n  Passes detail:`);
  for (const pass of loopResult.passes) {
    console.log(
      `    PASS ${pass.pass} | score=${pass.score.toFixed(2)} | growth=${pass.growthRatio.toFixed(2)}x | decision=${pass.decision} | missing=${pass.missingSections.length}`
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

  // Ringkasan akhir
  const avgGain =
    results.length > 0
      ? results.reduce((sum, r) => sum + r.scoreGain, 0) / results.length
      : 0;

  console.log(
    `\n=== QA SUMMARY ===\n` +
      `Total roles: ${results.length}\n` +
      `Avg score gain: ${avgGain.toFixed(2)}\n`
  );

  // Simpan hasil ke JSON untuk analisis lanjut
  try {
    fs.mkdirSync(OUTPUT_DIR, { recursive: true });
    fs.writeFileSync(OUTPUT_PATH, JSON.stringify(results, null, 2), "utf-8");
    console.log(`Saved JSON → ${OUTPUT_PATH}`);
  } catch (err) {
    console.error("Failed to write QA JSON output:", err);
  }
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

