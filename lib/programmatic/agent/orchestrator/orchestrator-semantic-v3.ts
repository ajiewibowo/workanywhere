// lib/programmatic/agent/orchestrator/orchestrator-semantic-v3.ts
// Phase 26 — Orchestrator Semantic v3 (FULL PIPELINE, SAFE MODE)
// ---------------------------------------------------------------
// Pipeline:
// 1) Semantic Rewrite v3
// 2) Enhancement v1
// 3) Evaluation v2
// 4) Policy v1
// 5) Safety Layer v1
// 6) Reasoner v1
// 7) (optional) Editorial Queue insert

import { semanticRewriteV3, type ModelCallFn } from "@/lib/programmatic/rewrite/semantic-rewrite-v3";
import { generateLayoutV1 } from "@/lib/programmatic/layout/layout-engine-v1";

import { enhanceContentV1 } from "@/lib/programmatic/agent/enhancer/enhancer-v1";
import { evaluateRewrite } from "@/lib/programmatic/agent/evaluator";
import { runQualityPolicy } from "@/lib/programmatic/agent/policy/quality-policy";
import { runRewriteSafety } from "@/lib/programmatic/agent/safety/rewrite_guard";
import { runReasoner } from "@/lib/programmatic/agent/reasoner/reasoner-v1";

// ⚠️ Optional: HANYA dijalankan jika enableEditorialInsert = true
import { insertEditorialQueue } from "@/lib/programmatic/editorial/insertEditorialQueue";

export type SemanticOrchestratorInput = {
  slug: string;
  sourceContent: string;
  evaluation?: any;
  enableEditorialInsert?: boolean; // default: false
  useRealModel?: boolean; // untuk switch mock → real LLM
};

export type SemanticOrchestratorStageName =
  | "semantic-rewrite"
  | "enhancement"
  | "evaluation"
  | "policy"
  | "safety"
  | "reasoner"
  | "editorial-save";

export type SemanticOrchestratorStageLog = {
  stage: SemanticOrchestratorStageName;
  ok: boolean;
  durationMs: number;
  reasons?: string[];
};

export type SemanticOrchestratorResult = {
  ok: boolean;
  slug: string;
  draft: string;
  enhanced: string;
  evaluation: any;
  policy: any;
  safety: any;
  decision: any;
  semanticMap: any;
  semanticDiagnostics: string[];
  meta: {
    durationMs: number;
  };
  logs: SemanticOrchestratorStageLog[];
};

// ---------------------------------------------------------------
// Model callers
// ---------------------------------------------------------------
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

  const json = await response.json() as {
    choices?: Array<{ message?: { content?: string } }>;
  };

  return json.choices?.[0]?.message?.content ?? "";
};

// ---------------------------------------------------------------
// FULL PIPELINE EXECUTION
// ---------------------------------------------------------------

export async function runSemanticOrchestration(
  input: SemanticOrchestratorInput
): Promise<SemanticOrchestratorResult> {
  const startedAt = Date.now();
  const logs: SemanticOrchestratorStageLog[] = [];

  const callModel = input.useRealModel ? realCallRewriteModel : mockCallRewriteModel;

  // -------------------------------------------------------------
  // 1) Layout
  // -------------------------------------------------------------
  const layout = generateLayoutV1({
    slug: input.slug,
    evaluation: input.evaluation,
  });

  // -------------------------------------------------------------
  // 2) Semantic Rewrite v3
  // -------------------------------------------------------------
  const t1 = Date.now();
  const semantic = await semanticRewriteV3({
    originalContent: input.sourceContent,
    evaluation: input.evaluation ?? null,
    layout,
    callModel,
  });
  logs.push({
    stage: "semantic-rewrite",
    ok: semantic.ok,
    durationMs: Date.now() - t1,
    reasons: semantic.diagnostics,
  });

  // -------------------------------------------------------------
  // 3) Enhancement v1
  // -------------------------------------------------------------
  const t2 = Date.now();
  const enhanceResult = await enhanceContentV1({
    slug: input.slug,
    original: input.sourceContent,
    rewritten: semantic.content,
  });
  const enhanced = enhanceResult.enhanced ?? semantic.content;
  logs.push({
    stage: "enhancement",
    ok: true,
    durationMs: Date.now() - t2,
    reasons: enhanceResult.reasons ?? [],
  });

  // -------------------------------------------------------------
  // 4) Evaluation v2
  // -------------------------------------------------------------
  const t3 = Date.now();
  const evaluation = await evaluateRewrite(input.sourceContent, enhanced);
  logs.push({
    stage: "evaluation",
    ok: true,
    durationMs: Date.now() - t3,
    reasons: evaluation.reasons ?? [],
  });

  // -------------------------------------------------------------
  // 5) Policy
  // -------------------------------------------------------------
  const t4 = Date.now();
  const reasonsSoFar: string[] = [
    `EvalOverall=${evaluation.overall_score}`,
    ...(evaluation.reasons ?? []),
  ];
  const policy = runQualityPolicy(evaluation as any, reasonsSoFar);
  logs.push({
    stage: "policy",
    ok: true,
    durationMs: Date.now() - t4,
    reasons: policy.policyReasons ?? [],
  });

  // -------------------------------------------------------------
  // 6) Safety
  // -------------------------------------------------------------
  const t5 = Date.now();
  const safety = runRewriteSafety(input.sourceContent, enhanced);
  logs.push({
    stage: "safety",
    ok: true,
    durationMs: Date.now() - t5,
    reasons: safety.reasons ?? [],
  });

  // -------------------------------------------------------------
  // 7) Reasoner v1
  // -------------------------------------------------------------
  const t6 = Date.now();
  const mergedReasons = [
    ...(evaluation?.reasons ?? []),
    ...(policy?.policyReasons ?? []),
    ...(safety?.reasons ?? []),
  ].filter(Boolean).map((r) => String(r));
  const reasonerOutput = runReasoner({
    draft: enhanced,
    evaluation,
    policy,
    safety,
    reasons: mergedReasons,
  });
  logs.push({
    stage: "reasoner",
    ok: true,
    durationMs: Date.now() - t6,
    reasons: reasonerOutput.decisionReasons,
  });

  // -------------------------------------------------------------
  // 8) OPTIONAL – Editorial Queue
  // -------------------------------------------------------------
  if (input.enableEditorialInsert) {
    const t7 = Date.now();
    await insertEditorialQueue({
      slug: input.slug,
      draft: enhanced,
      evaluation: evaluation,
      policy: policy,
      safety: safety,
      reasons: mergedReasons,
      decision: reasonerOutput.decision,
      decisionReason: reasonerOutput.decisionReasons.join("; "),
      metadata: {
        sourceContent: input.sourceContent,
        enhanced,
        costUsd: 0,
        durationMs: Date.now() - startedAt,
      },
    });
    logs.push({
      stage: "editorial-save",
      ok: true,
      durationMs: Date.now() - t7,
    });
  }

  // -------------------------------------------------------------
  // RETURN RESULT
  // -------------------------------------------------------------
  return {
    ok: true,
    slug: input.slug,
    draft: semantic.content,
    enhanced: enhanced,
    evaluation,
    policy,
    safety,
    decision: reasonerOutput.decision,
    semanticMap: semantic.semanticMap,
    semanticDiagnostics: semantic.diagnostics,
    meta: {
      durationMs: Date.now() - startedAt,
    },
    logs,
  };
}
