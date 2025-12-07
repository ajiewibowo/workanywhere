import { RewriteInput, RewriteOutput } from "./orchestrator-types";
import { createStageLogger } from "./orchestrator-logger";
import { rewriteForReadabilityMarkdown } from "@/lib/ai/readabilityRewrite";
import { evaluateRewrite } from "@/lib/programmatic/agent/evaluator/evaluator-md";
import { runQualityPolicy } from "@/lib/programmatic/agent/policy/quality-policy";
import { runRewriteSafety } from "@/lib/programmatic/agent/safety/rewrite_guard";
import { insertEditorialQueue } from "@/lib/programmatic/editorial/insertEditorialQueue";
import { estimateCostFromUsage } from "@/lib/ai/cost";
import { runReasoner } from "@/lib/programmatic/agent/reasoner/reasoner-v1";
import { enhanceContentV1 } from "@/lib/programmatic/agent/enhancer/enhancer-v1";
import { applyFactBlockV2 } from "@/lib/programmatic/injection/factblock/v2/factblock-runner";

function safeMergeReasons(...reasonArrays: any[][]): string[] {
  return reasonArrays
    .flat()
    .filter(Boolean)
    .map((r) => String(r));
}

export async function runRewriteOrchestration(
  input: RewriteInput
): Promise<RewriteOutput> {
  const logger = createStageLogger();
  const pipelineStart = Date.now();
  let totalCost = 0;

  // CONTAINER FOR RESULTS
  let draft = "";
  let enhanced = null;
  let evaluation: any = null;
  let policy: any = null;
  let safety: any = null;
  let mergedReasons: string[] = [];

  // ---------------------------------------------
  // STEP 1 — REWRITE
  // ---------------------------------------------
  try {
    const start = Date.now();
    const rewriteResult = await rewriteForReadabilityMarkdown({
      markdown: input.sourceContent,
      targetFlesch: 60,
      minWords: 400,
    });

    if (!rewriteResult.ok || !rewriteResult.markdown) {
      const duration = Date.now() - start;
      logger.logStage({
        stage: "rewrite",
        ok: false,
        durationMs: duration,
        reasons: [rewriteResult.reason || "Failed to rewrite"],
      });

      return {
        ok: false,
        stage: "rewrite",
        error: rewriteResult.reason || "Failed to rewrite",
      };
    }

    draft = rewriteResult.markdown;
    const costUsd = rewriteResult.usage
      ? estimateCostFromUsage(rewriteResult.usage)
      : 0;
    totalCost += costUsd;

    logger.logStage({
      stage: "rewrite",
      ok: true,
      durationMs: Date.now() - start,
      costUsd,
      reasons: [],
    });
  } catch (e: any) {
    const duration = Date.now() - pipelineStart;
    logger.logStage({
      stage: "rewrite",
      ok: false,
      durationMs: duration,
      reasons: [String(e)],
    });

    return {
      ok: false,
      stage: "rewrite",
      error: typeof e === "string" ? e : JSON.stringify(e, null, 2),
    };
  }

  // ---------------------------------------------
  // FACTBLOCK STAGE (Phase 23)
  // ---------------------------------------------
  try {
    const factRes = applyFactBlockV2(draft, {
      roleSlug: input.slug,
    });

    draft = factRes.content;

    logger.logStage({
      stage: "factblock",
      ok: true,
      durationMs: 0, // deterministic + no async calls
      costUsd: 0,
      reasons: [],
      diagnostics: factRes.diagnostics,
    });
  } catch (err) {
    logger.logStage({
      stage: "factblock",
      ok: false,
      durationMs: 0,
      costUsd: 0,
      reasons: [`FACTBLOCK_ERROR: ${(err as Error).message}`],
    });
  }

  // ---------------------------------------------
  // STEP 2 — ENHANCEMENT
  // ---------------------------------------------
  try {
    const start = Date.now();
    const result = await enhanceContentV1({
      slug: input.slug,
      original: input.sourceContent,
      rewritten: draft,
    });

    enhanced = result.enhanced;

    logger.logStage({
      stage: "enhancement",
      ok: true,
      durationMs: Date.now() - start,
      costUsd: 0, // cost handled inside rewrite stage
      reasons: result.reasons ?? [],
    });
  } catch (e: any) {
    logger.logStage({
      stage: "enhancement",
      ok: false,
      durationMs: 0,
      reasons: [String(e)],
    });

    // Enhancement failure doesn't block pipeline, continue with draft
  }

  // ---------------------------------------------
  // STEP 3 — EVALUATOR
  // ---------------------------------------------
  try {
    const start = Date.now();
    evaluation = await evaluateRewrite(input.sourceContent, enhanced ?? draft);

    // Estimate cost for evaluator (GPT-4o-mini call)
    // Note: evaluator doesn't return usage, so we estimate 0 or track separately
    const evalCostUsd = 0; // TODO: add usage tracking to evaluator
    totalCost += evalCostUsd;

    logger.logStage({
      stage: "evaluation",
      ok: true,
      durationMs: Date.now() - start,
      costUsd: evalCostUsd,
      reasons: evaluation.reasons ?? [],
    });
  } catch (e: any) {
    logger.logStage({
      stage: "evaluation",
      ok: false,
      durationMs: 0,
      reasons: [String(e)],
    });

    return {
      ok: false,
      stage: "evaluation",
      error: typeof e === "string" ? e : JSON.stringify(e, null, 2),
    };
  }

  // ---------------------------------------------
  // STEP 4 — QUALITY POLICY
  // ---------------------------------------------
  try {
    const start = Date.now();
    // Build reasons array from evaluator results
    const reasonsSoFar: string[] = [
      `EvalOverall=${evaluation.overall_score}`,
      ...(evaluation.reasons ?? []),
    ];

    policy = runQualityPolicy(evaluation, reasonsSoFar);

    logger.logStage({
      stage: "policy",
      ok: true,
      durationMs: Date.now() - start,
      reasons: policy.policyReasons ?? [],
    });
  } catch (e: any) {
    logger.logStage({
      stage: "policy",
      ok: false,
      durationMs: 0,
      reasons: [String(e)],
    });

    return {
      ok: false,
      stage: "policy",
      error: typeof e === "string" ? e : JSON.stringify(e, null, 2),
    };
  }

  // ---------------------------------------------
  // STEP 5 — SAFETY LAYER
  // ---------------------------------------------
  try {
    const start = Date.now();
    safety = runRewriteSafety(input.sourceContent, enhanced ?? draft);

    logger.logStage({
      stage: "safety",
      ok: true,
      durationMs: Date.now() - start,
      reasons: safety.reasons ?? [],
    });
  } catch (e: any) {
    logger.logStage({
      stage: "safety",
      ok: false,
      durationMs: 0,
      reasons: [String(e)],
    });

    return {
      ok: false,
      stage: "safety",
      error: typeof e === "string" ? e : JSON.stringify(e, null, 2),
    };
  }

  // ---------------------------------------------
  // MERGE REASONS (sanitized + stable)
  // ---------------------------------------------
  mergedReasons = safeMergeReasons(
    evaluation?.reasons ?? [],
    policy?.policyReasons ?? [],
    safety?.reasons ?? []
  );

  logger.logStage({
    stage: "merge_reasons",
    ok: true,
    durationMs: 0,
    reasons: mergedReasons,
  });

  // ---------------------------------------------
  // STEP 6 — REASONER DECISION
  // ---------------------------------------------
  const reasonerOutput = runReasoner({
    draft: enhanced ?? draft,
    evaluation,
    policy,
    safety,
    reasons: mergedReasons,
  });

  logger.logStage({
    stage: "reasoner",
    ok: true,
    durationMs: 0,
    reasons: reasonerOutput.decisionReasons,
  });

  // ---------------------------------------------
  // STEP 7 — SAVE TO EDITORIAL QUEUE
  // ---------------------------------------------
  try {
    const start = Date.now();

    const saveResult = await insertEditorialQueue({
      slug: input.slug,
      draft: enhanced ?? draft,
      evaluation: evaluation,
      policy: policy,
      safety: safety,
      reasons: mergedReasons,
      decision: reasonerOutput.decision,
      decisionReason: reasonerOutput.decisionReasons.join("; "),
      metadata: {
        sourceContent: input.sourceContent,
        enhanced,
        costUsd: totalCost,
        durationMs: Date.now() - pipelineStart,
      },
    });

    // Handle skipped case (no env vars in local dev)
    if (saveResult.skipped) {
      logger.logStage({
        stage: "save",
        ok: true,
        durationMs: Date.now() - start,
        reasons: ["[SAFE-DB] Skipped DB insert (no Supabase env)"],
      });
    } else {
      logger.logStage({
        stage: "save",
        ok: true,
        durationMs: Date.now() - start,
        reasons: [],
      });
    }
  } catch (e: any) {
    logger.logStage({
      stage: "save",
      ok: false,
      durationMs: 0,
      reasons: [String(e)],
    });

    return {
      ok: false,
      stage: "save",
      error: typeof e === "string" ? e : JSON.stringify(e, null, 2),
    };
  }

  // ---------------------------------------------
  // FINAL OUTPUT
  // ---------------------------------------------
  const pipelineDuration = Date.now() - pipelineStart;

  return {
    ok: true,
    draft: enhanced ?? draft,
    evaluation,
    policy,
    safety,
    reasons: mergedReasons,
    decision: reasonerOutput.decision,
    decisionReasons: reasonerOutput.decisionReasons,
    meta: {
      durationMs: pipelineDuration,
      costUsd: totalCost,
      logs: logger.getLogs(),
    },
  };
}

