// lib/programmatic/agent/orchestrator/orchestrator-semantic-loop-v1.ts
// Phase 27 — Multi-Pass Rewrite Loop v1
// Deterministic, max 3 passes, early stopping, weak-targeting.

import { cleanPhase28Templates } from "@/lib/programmatic/enrichment/phase28-template-cleaner";
import { semanticRewriteV3, type ModelCallFn } from "@/lib/programmatic/rewrite/semantic-rewrite-v3";
import { generateLayoutV1 } from "@/lib/programmatic/layout/layout-engine-v1";
import { enhanceContentV1 } from "@/lib/programmatic/agent/enhancer/enhancer-v1";
import { evaluateRewrite } from "@/lib/programmatic/agent/evaluator";
import { runRewriteSafety } from "@/lib/programmatic/agent/safety/rewrite_guard";
import { runReasoner } from "@/lib/programmatic/agent/reasoner/reasoner-v1";
import { runQualityPolicy } from "@/lib/programmatic/agent/policy/quality-policy";
import { runPhase28Enrichment } from "@/lib/programmatic/enrichment/phase28-orchestrator-hook";
import { runPhase29InternalLinks } from "@/lib/programmatic/enrichment/phase29-orchestrator-hook";
import { runStyleGovernanceHook } from "@/lib/programmatic/style/style-orchestrator-hook";

export interface RewriteLoopOptions {
  maxPasses?: number; 
  debug?: boolean;
  useRealModel?: boolean; 
  minPasses?: number; 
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
  phase28Facts?: any; // Dataset used in Phase 28 enrichment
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
  if (!apiKey) throw new Error("OPENAI_API_KEY is not set");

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

  if (!response.ok) throw new Error(`OpenAI API error: ${response.status}`);

  const json = (await response.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };

  return json.choices?.[0]?.message?.content ?? "";
};

/**
 * Multi-Pass Rewrite Loop v1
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

  // ============================================================
  // [PATCH] CONTEXT FALLBACK (Fixes QA crash "context undefined")
  // ============================================================
  if (!context) {
    context = {
      slug: "unknown-role",
      evaluation: null,
    };
  }
  if (!context.evaluation) {
    context.evaluation = null;
  }
  // ============================================================

  const maxPasses = opts.maxPasses ?? 3;
  const minPasses = opts.minPasses ?? 1;
  const passes: RewriteLoopResult["passes"] = [];

  let bestDraft = originalDraft;
  let bestScore = 0;

  let currentDraft = originalDraft;
  let currentEvaluation = context.evaluation ?? null;

  const callModel = opts.useRealModel ? realCallRewriteModel : mockCallRewriteModel;

  for (let pass = 1; pass <= maxPasses; pass++) {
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

    if (!rewritten.ok) break;

    const enhanceResult = await enhanceContentV1({
      slug: context.slug,
      original: originalDraft,
      rewritten: rewritten.content,
    });

    const enhanced = enhanceResult.enhanced ?? rewritten.content;
    const evaluation = await evaluateRewrite(originalDraft, enhanced);

    const score = evaluation?.overall_score ?? 0;
    const flags = evaluation?.flags ?? [];
    const missingSections = flags.filter((f: string) => f.startsWith("missing_"));

    const originalLength = originalDraft?.length ?? 0;
    const enhancedLength = enhanced?.length ?? 0;
    const growthRatio = originalLength > 0 ? enhancedLength / originalLength : 1.0;

    const safety = runRewriteSafety(originalDraft, enhanced);

    const reasonsSoFar: string[] = [
      `EvalOverall=${score}`,
      ...(evaluation.reasons ?? []),
    ];

    const policy = runQualityPolicy(evaluation as any, reasonsSoFar);

    const mergedReasons = [
      ...(evaluation?.reasons ?? []),
      ...(policy?.policyReasons ?? []),
      ...(safety?.reasons ?? []),
    ].filter(Boolean);

    const reasonerOutput = runReasoner({
      draft: enhanced,
      evaluation,
      policy,
      safety,
      reasons: mergedReasons,
    });

    let decision = reasonerOutput.decision;

    if (growthRatio > 1.3) decision = "EDITORIAL_REVIEW";
    if (flags.includes("red_flag")) decision = "EDITORIAL_REVIEW";

    passes.push({
      pass,
      draft: enhanced,
      evaluation,
      decision,
      score,
      growthRatio,
      missingSections,
    });

    if (score > bestScore) {
      bestScore = score;
      bestDraft = enhanced;
    }

    if (decision === "AUTO_PUBLISH" && pass >= minPasses) break;

    if (pass > 1) {
      const prevScore = passes[passes.length - 2]?.score ?? 0;
      const scoreGain = score - prevScore;
      if (scoreGain < 0.2) break;
    }

    currentDraft = enhanced;
    currentEvaluation = evaluation;
  }

  // ===============================
  // PHASE 28 ENRICHMENT HOOK
  // ===============================
  let phase28Facts: any = null;
  try {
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
        return { text: () => result };
      },
    };

    // Store dataset for Phase 33 - wiring real marketFacts
    const dataset = context.facts || context.dataset || {};
    phase28Facts = dataset;

    const enriched = await runPhase28Enrichment({
      role: context.slug,
      dataset,
      skills: context.skills || {},
      model: modelAdapter,
      originalMarkdown: bestDraft,
    });

    // ⬇️ NEW: bersihin sisa prompt/template MOCK
    const cleaned = cleanPhase28Templates(enriched.markdown);
    bestDraft = cleaned;
  } catch (err: any) {
    if (opts.debug) {
      console.log(`[Phase 28] Enrichment failed: ${err.message}`);
    }
  }

  // Phase 29 internal links
  try {
    const phase29 = runPhase29InternalLinks({
      slug: context.slug,
      originalMarkdown: bestDraft,
    });
    bestDraft = phase29.markdown;
  } catch {}

  // Phase 30 style governance
  try {
    const styleResult = await runStyleGovernanceHook(bestDraft, {
      debug: opts.debug,
    });
    bestDraft = styleResult.markdown;
  } catch {}

  const finalPass = passes[passes.length - 1];
  return {
    finalDraft: bestDraft,
    finalEvaluation: finalPass?.evaluation,
    finalDecision: finalPass?.decision ?? "REVIEW",
    passes,
    phase28Facts,
  };
}
