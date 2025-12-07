// lib/programmatic/rewrite/rewrite-planner.ts
// Phase 26 — Semantic Rewrite Engine v3
// Deterministic rewrite planning based on semantic map + layout

import type { SemanticMap } from "./semantic-map";

export type RewriteActionType =
  | "full-rewrite"
  | "enhance"
  | "generate"
  | "keep";

export type RewriteBlockPlan = {
  blockId: string; // e.g. "overview", "key-insights", "responsibilities", "skills", "faq", "cluster-extra"
  action: RewriteActionType;
  reasons: string[];
  priority: number; // lower = higher priority (0,1,2,...)
};

export type RewritePlan = {
  blocks: RewriteBlockPlan[];
  diagnostics: string[];
};

/**
 * Normalizes layout blocks to a simple structure we can reason about.
 * We intentionally keep this loose to avoid tight coupling to layout engine types.
 */
function normalizeLayoutBlocks(layout: any): { id: string; required?: boolean }[] {
  if (!layout || !Array.isArray(layout.blocks)) {
    return [];
  }

  return layout.blocks.map((b: any) => ({
    id: String(b.id ?? b.type ?? "unknown"),
    required: Boolean(b.required),
  }));
}

/**
 * Decide default action based on block id.
 * This is the base policy before semantic map adjustments.
 */
function getDefaultActionForBlock(blockId: string): RewriteActionType {
  switch (blockId) {
    case "overview":
      return "full-rewrite";
    case "key-insights":
      return "enhance";
    case "responsibilities":
      return "enhance";
    case "skills":
      return "enhance";
    case "faq":
      return "keep";
    default:
      return "enhance";
  }
}

/**
 * Build a deterministic rewrite plan based on semantic map + layout blocks.
 */
export function buildRewritePlan(options: {
  semanticMap: SemanticMap;
  layout: any;
}): RewritePlan {
  const { semanticMap, layout } = options;
  const diagnostics: string[] = [];

  const blocks = normalizeLayoutBlocks(layout);
  if (blocks.length === 0) {
    diagnostics.push("NO_LAYOUT_BLOCKS_FOUND");
  }

  const { missing, weak, priority } = semanticMap;

  const plans: RewriteBlockPlan[] = [];

  // 1) Handle existing blocks from layout
  blocks.forEach((block, index) => {
    const id = block.id;
    const reasons: string[] = [];
    let action: RewriteActionType = getDefaultActionForBlock(id);

    // If this block is explicitly marked missing in semantic map,
    // we treat it as "generate" (meaning: content not present yet).
    if (missing.includes(id)) {
      action = "generate";
      reasons.push("BLOCK_MISSING_BY_EVALUATION");
    }

    // Weakness adjustments (clarity/structure/factual-depth) applied to key blocks
    if (["overview", "key-insights", "responsibilities", "skills"].includes(id)) {
      if (weak.includes("clarity")) {
        reasons.push("GLOBAL_WEAK_CLARITY");
        if (action === "keep") action = "enhance";
      }
      if (weak.includes("structure")) {
        reasons.push("GLOBAL_WEAK_STRUCTURE");
        if (action === "keep") action = "enhance";
      }
      if (weak.includes("factual-depth")) {
        reasons.push("GLOBAL_WEAK_FACTUAL_DEPTH");
        if (action === "keep") action = "enhance";
      }
    }

    // Required blocks get at least enhance/full-rewrite (never keep if weak)
    if (block.required && action === "keep" && weak.length > 0) {
      action = "enhance";
      reasons.push("REQUIRED_BLOCK_UPLIFT");
    }

    // Priority index: lower = more important
    const basePriority = priority.indexOf(id);
    const resolvedPriority = basePriority === -1 ? 999 : basePriority;

    plans.push({
      blockId: id,
      action,
      reasons,
      priority: resolvedPriority,
    });
  });

  // 2) Handle semanticMap.missing blocks that are not present in layout at all
  missing.forEach((missingId) => {
    const existsInPlan = plans.some((p) => p.blockId === missingId);
    if (!existsInPlan) {
      plans.push({
        blockId: missingId,
        action: "generate",
        reasons: ["MISSING_BLOCK_NOT_IN_LAYOUT"],
        priority: 0, // top priority
      });
    }
  });

  // 3) Sort plans by priority, then stable by block order
  plans.sort((a, b) => a.priority - b.priority);

  if (plans.length === 0) {
    diagnostics.push("EMPTY_REWRITE_PLAN");
  }

  return {
    blocks: plans,
    diagnostics,
  };
}

