// lib/programmatic/enrichment/phase28-orchestrator-hook.ts
// Phase 28 – Knowledge Fusion Layer Integration
// Safe, deterministic, layout-aware merging

import { enrichFactsV3 } from "./facts-v3";
import { enrichSkillsFusionV2 } from "./skills-fusion-v2";
import { enrichMarketSignals } from "./market-signals";
import type { MarketFacts } from "../ui-mapper/schema";

export async function runPhase28Enrichment({
  role,
  dataset,
  skills,
  model,
  originalMarkdown,
}: {
  role: string;
  dataset: any;
  skills: any;
  model: any;
  originalMarkdown: string;
}) {
  const diagnostics: string[] = [];

  // 1) Generate each block independently
  const facts = await enrichFactsV3({ role, dataset });
  diagnostics.push(...facts.diagnostics);

  const skillsFusion = await enrichSkillsFusionV2({ role, skills, model });
  diagnostics.push(...skillsFusion.diagnostics);

  const signals = await enrichMarketSignals({ role, model });
  diagnostics.push(...signals.diagnostics);

  // 2) Build final enrichment block
  const enrichment = [
    facts.markdown,
    skillsFusion.markdown,
    signals.markdown,
  ]
    .filter(Boolean)
    .join("\n\n");

  // 3) Layout-aware merge:
  // Insert BEFORE FAQ section OR at end of document.
  let merged = originalMarkdown;

  const faqIndex = originalMarkdown.indexOf("## FAQ");
  if (faqIndex !== -1) {
    // Sisipkan sebelum FAQ
    merged =
      originalMarkdown.slice(0, faqIndex) +
      "\n\n" +
      enrichment +
      "\n\n" +
      originalMarkdown.slice(faqIndex);
  } else {
    merged = originalMarkdown + "\n\n" + enrichment;
  }

  diagnostics.push("phase28:merge:complete");

  return {
    markdown: merged.trim(),
    diagnostics,
  };
}

/**
 * Minimal shape untuk data Facts v3 yang kita butuhkan
 * Sesuaikan dengan struktur sebenarnya kalau perlu.
 */
export interface Phase28FactsInput {
  salary?: {
    low?: number | null;
    high?: number | null;
    min?: number | null;
    max?: number | null;
    region?: string | null;
    currency?: string | null;
  };
  tags?: string[];
  techStacks?: string[]; // Can be mapped to tags if tags not provided
  source?: string | null;
  trendLabel?: string | null;
  activeRoles?: number | null;
  velocityLabel?: string | null;
  hiringVelocity?: string | null;
  topCompanies?: string[];
  demandYoY?: number | null;
}

/**
 * Utility: mengubah output Facts v3 / context Phase 28
 * menjadi MarketFacts yang dipakai UI.
 *
 * NOTE:
 * - Tidak ada LLM call di sini
 * - Pure function, deterministic
 */
export function buildMarketFactsFromPhase28(
  facts: Phase28FactsInput | null | undefined
): MarketFacts {
  if (!facts) {
    return {
      salaryMin: null,
      salaryMax: null,
      region: null,
      tags: [],
      source: null,
      trendLabel: null,
      activeRoles: null,
      velocity: null,
      topCompanies: [],
    };
  }

  const anyFacts = facts as any;

  // Beberapa kemungkinan shape salary:
  // - facts.salary.low / facts.salary.high / facts.salary.region
  // - facts.salaryMin / facts.salaryMax
  // - facts.min / facts.max
  const salaryObj = facts.salary ?? {};

  const salaryMin =
    salaryObj.low ??
    salaryObj.min ??
    anyFacts.salaryMin ??
    anyFacts.min ??
    null;

  const salaryMax =
    salaryObj.high ??
    salaryObj.max ??
    anyFacts.salaryMax ??
    anyFacts.max ??
    null;

  const region =
    salaryObj.region ??
    anyFacts.region ??
    anyFacts.salaryRegion ??
    null;

  // Tags bisa datang dari tags atau techStacks
  const tags: string[] =
    facts.tags ??
    (anyFacts.tags as string[] | undefined) ??
    (anyFacts.techStacks as string[] | undefined) ??
    [];

  const topCompanies: string[] =
    (anyFacts.topCompanies as string[] | undefined) ??
    (facts.topCompanies as string[] | undefined) ??
    [];

  return {
    salaryMin,
    salaryMax,
    region,
    tags,
    source: facts.source ?? anyFacts.source ?? null,
    trendLabel: facts.trendLabel ?? anyFacts.trendLabel ?? null,
    activeRoles: facts.activeRoles ?? anyFacts.activeRoles ?? null,
    velocity: facts.velocityLabel ?? anyFacts.velocityLabel ?? facts.hiringVelocity ?? null,
    topCompanies,
  };
}
