// lib/programmatic/style/style-orchestrator-hook.ts
// Phase 30 – Editorial Governance Hook
// AJIE SAFE MODE — deterministic, server-only, no global mutation

import { evaluateStyle } from "./style-evaluator";
import { fixStyle } from "./style-fixer";

export interface StyleOrchestratorResult {
  markdown: string;
  evaluation: {
    styleScore: number;
    clarityScore: number;
    toneScore: number;
    readabilityScore: number;
  };
  fixed: boolean;
  diagnostics: string[];
}

/**
 * Hook ini dipanggil SETELAH Phase 29:
 *
 * rewrite → loop → enrichment → linking → style hook → reasoner
 *
 * 🧠 Behavior:
 * 1. Evaluate style
 * 2. Jika skor < threshold → apply micro-fix
 * 3. Validasi growth ratio & layout safety
 * 4. Return final markdown + metadata
 */
export async function runStyleGovernanceHook(
  markdown: string,
  opts: { debug?: boolean } = {}
): Promise<StyleOrchestratorResult> {
  const { debug = false } = opts;

  const diagnostics: string[] = [];

  // ─────────────────────────────────────────────
  // 1) STYLE EVALUATION
  // ─────────────────────────────────────────────

  const evaluation = await evaluateStyle({
    markdown,
    debug,
  });

  if (debug) {
    console.log("[style-hook] evaluation:", evaluation);
  }

  const { styleScore, clarityScore, toneScore, readabilityScore } = evaluation;

  const scores = [styleScore, clarityScore, toneScore, readabilityScore];
  const minScore = Math.min(...scores);

  // Early exit — no fix needed
  if (minScore >= 7.0) {
    diagnostics.push("style_ok:no_fix_needed");
    return {
      markdown,
      evaluation,
      fixed: false,
      diagnostics,
    };
  }

  diagnostics.push(`style_fix_triggered:min_score_${minScore}`);

  // ─────────────────────────────────────────────
  // 2) APPLY FIX
  // ─────────────────────────────────────────────

  const fixResult = await fixStyle({
    markdown,
    evaluation,
    debug,
  });

  if (debug) {
    console.log("[style-hook] fixResult:", fixResult);
  }

  if (!fixResult.applied) {
    diagnostics.push("fix_rejected_or_not_applied");
    return {
      markdown,
      evaluation,
      fixed: false,
      diagnostics: [...diagnostics, ...fixResult.diagnostics],
    };
  }

  const fixedMarkdown = fixResult.fixedMarkdown;
  diagnostics.push("fix_applied_successfully");

  // ─────────────────────────────────────────────
  // 3) RE-EVALUATE (POST-FIX SAFETY CHECK)
  // ─────────────────────────────────────────────

  const postEval = await evaluateStyle({
    markdown: fixedMarkdown,
    debug,
  });

  if (debug) {
    console.log("[style-hook] post-evaluation:", postEval);
  }

  const postScores = [
    postEval.styleScore,
    postEval.clarityScore,
    postEval.toneScore,
    postEval.readabilityScore,
  ];

  // If post-fix scores got worse → rollback
  if (Math.min(...postScores) < minScore) {
    diagnostics.push("rollback:post_fix_score_dropped");
    return {
      markdown, // return original
      evaluation,
      fixed: false,
      diagnostics,
    };
  }

  diagnostics.push("post_fix_validation_passed");

  // ─────────────────────────────────────────────
  // FINAL → return fixed version
  // ─────────────────────────────────────────────

  return {
    markdown: fixedMarkdown,
    evaluation: postEval,
    fixed: true,
    diagnostics: [...diagnostics, ...fixResult.diagnostics],
  };
}
