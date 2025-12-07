// lib/programmatic/agent/orchestrator/orchestrator-semantic-loop-v1.ts
// Phase 27 — Multi-Pass Rewrite Loop v1
// Deterministic, max 3 passes, early stopping, weak-targeting.

import { semanticRewriteV3, type ModelCallFn } from "@/lib/programmatic/rewrite/semantic-rewrite-v3";
import { generateLayoutV1 } from "@/lib/programmatic/layout/layout-engine-v1";
import { enhanceContentV1 } from "@/lib/programmatic/agent/enhancer/enhancer-v1";
import { evaluateRewrite } from "@/lib/programmatic/agent/evaluator";
import { runRewriteSafety } from "@/lib/programmatic/agent/safety/rewrite_guard";
import { runReasoner } from "@/lib/programmatic/agent/reasoner/reasoner-v1";
import { runQualityPolicy } from "@/lib/programmatic/agent/policy/quality-policy";
import { runPhase28Enrichment } from "@/lib/programmatic/enrichment/phase28-orchestrator-hook";
import { runPhase29InternalLinks } from "@/lib/programmatic/enrichment/phase29-orchestrator-hook";

export interface RewriteLoopOptions {
  maxPasses?: number; // default: 3
  debug?: boolean;
  useRealModel?: boolean; // default: false
  minPasses?: number; // default: 1 (untuk QA bisa di-set 2)
}

export interface RewriteLoopResult {
  finalDraft: string;
  finalEvaluation: any;
  finalDecision: string;
  passes: Array<{
    pass: number;
    draft: string;
    evaluation: any;
    decision: string;
    score: number;
    growthRatio: number;
    missingSections: string[];
  }>;
}

// Model callers
const mockCallRewriteModel: ModelCallFn = async ({ system, user }) => {
  if (user.includes("MISSING_SECTION_HEADING")) {
    return `Generated section (MOCK).\n\n- Replace with real model soon.`;
  }
  if (user.includes("EXISTING_SECTION_MARKDOWN")) {
    return `Rewritten section (MOCK) for QA.\n\n${user.slice(0, 150)}...`;
  }
  return `Enhanced section (MOCK).\n\n${user.slice(0, 150)}...`;
};

const realCallRewriteModel: ModelCallFn = async ({ system, user }) => {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    throw new Error("OPENAI_API_KEY is not set");
  }

  const response = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: "gpt-4o-mini",
      temperature: 0.2,
      max_tokens: 800,
      messages: [
        { role: "system", content: system },
        { role: "user", content: user },
      ],
    }),
  });

  if (!response.ok) {
    throw new Error(`OpenAI API error: ${response.status}`);
  }

  const json = (await response.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };

  return json.choices?.[0]?.message?.content ?? "";
};

/**
 * Multi-Pass Rewrite Loop v1
 * 1) rewrite → 2) enhance → 3) evaluate → 4) reason → (repeat or stop)
 */
export async function runSemanticRewriteLoop(
  originalDraft: string,
  context: {
    slug: string;
    evaluation?: any;
    [key: string]: any;
  },
  opts: RewriteLoopOptions = {}
): Promise<RewriteLoopResult> {
  const maxPasses = opts.maxPasses ?? 3;
  const minPasses = opts.minPasses ?? 1;
  const passes: RewriteLoopResult["passes"] = [];

  let bestDraft = originalDraft;
  let bestScore = 0;

  let currentDraft = originalDraft;
  let currentEvaluation = context.evaluation ?? null;

  const callModel = opts.useRealModel ? realCallRewriteModel : mockCallRewriteModel;

  for (let pass = 1; pass <= maxPasses; pass++) {
    // ===============================
    // 1) SEMANTIC REWRITE V3
    // ===============================
    const layout = generateLayoutV1({
      slug: context.slug,
      evaluation: currentEvaluation,
    });

    const rewritten = await semanticRewriteV3({
      originalContent: currentDraft,
      evaluation: currentEvaluation,
      layout,
      callModel,
    });

    if (!rewritten.ok) {
      // If rewrite fails, break early
      if (opts.debug) {
        console.log(`[Loop Pass ${pass}] Rewrite failed, stopping`);
      }
      break;
    }

    // ===============================
    // 2) ENHANCEMENT V1
    // ===============================
    const enhanceResult = await enhanceContentV1({
      slug: context.slug,
      original: originalDraft,
      rewritten: rewritten.content,
    });

    const enhanced = enhanceResult.enhanced ?? rewritten.content;

    // ===============================
    // 3) EVALUATION V2
    // ===============================
    const evaluation = await evaluateRewrite(originalDraft, enhanced);

    const score = evaluation?.overall_score ?? 0;
    const flags = evaluation?.flags ?? [];
    const missingSections = flags.filter((f: string) => f.startsWith("missing_"));
    
    // Calculate growth ratio manually
    const originalLength = originalDraft?.length ?? 0;
    const enhancedLength = enhanced?.length ?? 0;
    const growthRatio = originalLength > 0 ? enhancedLength / originalLength : 1.0;

    // ===============================
    // 4) SAFETY GUARDS
    // ===============================
    const safety = runRewriteSafety(originalDraft, enhanced);

    // Apply safety guards (check for red flags)
    if (safety.ok === false) {
      if (opts.debug) {
        console.log(`[Loop Pass ${pass}] Safety check failed, stopping`);
      }
      break;
    }

    // ===============================
    // 5) POLICY CHECK
    // ===============================
    const reasonsSoFar: string[] = [
      `EvalOverall=${score}`,
      ...(evaluation.reasons ?? []),
    ];
    const policy = runQualityPolicy(evaluation as any, reasonsSoFar);

    // ===============================
    // 6) REASONER DECISION
    // ===============================
    const mergedReasons = [
      ...(evaluation?.reasons ?? []),
      ...(policy?.policyReasons ?? []),
      ...(safety?.reasons ?? []),
    ]
      .filter(Boolean)
      .map((r) => String(r));

    const reasonerOutput = runReasoner({
      draft: enhanced,
      evaluation,
      policy,
      safety,
      reasons: mergedReasons,
    });

    let decision = reasonerOutput.decision;

    // Override decision jika growth / flags jelek
    if (growthRatio > 1.3) {
      if (opts.debug) {
        console.log(
          `[Loop Pass ${pass}] Growth ratio ${growthRatio.toFixed(
            2,
          )} > 1.3, forcing EDITORIAL_REVIEW`,
        );
      }
      decision = "EDITORIAL_REVIEW";
    }

    if (flags.includes("red_flag")) {
      if (opts.debug) {
        console.log(`[Loop Pass ${pass}] Red flag detected, forcing EDITORIAL_REVIEW`);
      }
      decision = "EDITORIAL_REVIEW";
    }

    // Log pass result
    passes.push({
      pass,
      draft: enhanced,
      evaluation,
      decision,
      score,
      growthRatio,
      missingSections,
    });

    // Track best draft
    if (score > bestScore) {
      bestScore = score;
      bestDraft = enhanced;
    }

    // ===============================
    // EARLY STOPPING RULES
    // ===============================

    // A. Perfect decision (dengan minPasses check untuk QA mode)
    if (decision === "AUTO_PUBLISH" && pass >= minPasses) {
      if (opts.debug) {
        console.log(
          `[Loop Pass ${pass}] AUTO_PUBLISH decision, stopping at pass ${pass} (minPasses=${minPasses})`,
        );
      }
      break;
    }

    // B. Score improvement < 0.2
    if (pass > 1) {
      const prevScore = passes[passes.length - 2]?.score ?? 0;
      const scoreGain = score - prevScore;
      if (scoreGain < 0.2) {
        if (opts.debug) {
          console.log(
            `[Loop Pass ${pass}] Score gain ${scoreGain.toFixed(2)} < 0.2, stopping`
          );
        }
        break;
      }
    }

    // ===============================
    // NEXT PASS SETUP
    // ===============================
    currentDraft = enhanced;
    currentEvaluation = evaluation;
  }

  // ===============================
  // PHASE 28 ENRICHMENT HOOK
  // ===============================
  // Apply knowledge fusion layer after loop completes
  // This enriches the final draft with facts, skills, and market signals
  try {
    // Create model adapter for enrichment hook
    const modelAdapter = {
      generateText: async (params: {
        model: string;
        max_tokens: number;
        temperature: number;
        messages: Array<{ role: string; content: string }>;
      }) => {
        const systemMsg = params.messages.find((m) => m.role === "system")?.content || "";
        const userMsg = params.messages.find((m) => m.role === "user")?.content || "";
        const result = await callModel({ system: systemMsg, user: userMsg });
        return {
          text: () => result,
        };
      },
    };

    const enriched = await runPhase28Enrichment({
      role: context.slug,
      dataset: context.facts || context.dataset || {},
      skills: context.skills || {},
      model: modelAdapter,
      originalMarkdown: bestDraft,
    });

    // Update bestDraft with enriched content
    bestDraft = enriched.markdown;
  } catch (err: any) {
    // If enrichment fails, continue with original draft
    if (opts.debug) {
      console.log(`[Phase 28] Enrichment failed: ${err.message}`);
    }
  }

  // ===============================
  // PHASE 29 INTERNAL LINKS HOOK
  // ===============================
  // Apply internal linking after Phase 28 enrichment
  try {
    const phase29 = runPhase29InternalLinks({
      slug: context.slug,
      originalMarkdown: bestDraft,
    });

    // Update bestDraft with Phase 29 internal links
    bestDraft = phase29.markdown;
  } catch (err: any) {
    // If Phase 29 fails, continue with Phase 28 enriched content
    if (opts.debug) {
      console.log(`[Phase 29] Internal links failed: ${err.message}`);
    }
  }

  const finalPass = passes[passes.length - 1];
  return {
    finalDraft: bestDraft,
    finalEvaluation: finalPass?.evaluation,
    finalDecision: finalPass?.decision ?? "REVIEW",
    passes,
  };
}

