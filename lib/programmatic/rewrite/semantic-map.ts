// lib/programmatic/rewrite/semantic-map.ts
// Phase 26 — Semantic Rewrite Engine v3
// Pure, deterministic, idempotent

export type SemanticMap = {
  missing: string[];
  weak: string[];
  priority: string[];
  diagnostics: string[];
};

export function extractSemanticMap(evaluation: any, layout: any): SemanticMap {
  const missing: string[] = [];
  const weak: string[] = [];
  const priority: string[] = [];
  const diagnostics: string[] = [];

  if (!evaluation) {
    diagnostics.push("NO_EVALUATION_DATA");
    return { missing, weak, priority, diagnostics };
  }

  const flags = evaluation.flags ?? [];
  const clarity = evaluation.clarity_score ?? 0;
  const structure = evaluation.structure_score ?? 0;
  const factual = evaluation.factual_depth_score ?? 0;

  // ---- Missing Section Detection ----
  if (flags.includes("missing_overview")) missing.push("overview");
  if (flags.includes("missing_key_insights")) missing.push("key-insights");
  if (flags.includes("missing_responsibilities")) missing.push("responsibilities");
  if (flags.includes("missing_skills")) missing.push("skills");

  // ---- Weak Content Detection (score below threshold) ----
  if (clarity < 6) weak.push("clarity");
  if (structure < 6) weak.push("structure");
  if (factual < 6) weak.push("factual-depth");

  // ---- Priority Determination ----
  // Missing sections always top priority.
  priority.push(...missing);

  // Weak signals next.
  if (weak.includes("clarity")) priority.push("improve-clarity");
  if (weak.includes("structure")) priority.push("improve-structure");
  if (weak.includes("factual-depth")) priority.push("deepening-facts");

  // ---- Layout-aware adjustments ----
  if (layout?.blocks?.length) {
    diagnostics.push("LAYOUT_BLOCKS_OK");
  } else {
    diagnostics.push("LAYOUT_BLOCKS_MISSING");
  }

  // Excessive growth flag
  if (flags.includes("excessive_growth")) {
    diagnostics.push("EXCESSIVE_GROWTH_DETECTED");
    priority.push("reduce-growth");
  }

  // Deduplicate priority list
  const priorityFinal = Array.from(new Set(priority));

  return {
    missing,
    weak,
    priority: priorityFinal,
    diagnostics,
  };
}

