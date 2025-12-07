// lib/programmatic/enrichment/phase28-orchestrator-hook.ts
// Phase 28 – Knowledge Fusion Layer Integration
// Safe, deterministic, layout-aware merging

import { enrichFactsV3 } from "./facts-v3";
import { enrichSkillsFusionV2 } from "./skills-fusion-v2";
import { enrichMarketSignals } from "./market-signals";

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

