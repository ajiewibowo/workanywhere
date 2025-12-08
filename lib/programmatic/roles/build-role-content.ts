// lib/programmatic/roles/build-role-content.ts

import { mapMarkdownToRoleJSON } from "../ui-mapper";
import {
  buildMarketFactsFromPhase28,
  Phase28FactsInput,
} from "../enrichment/phase28-orchestrator-hook";
import {
  RoleContent,
  defaultRoleContent,
} from "../ui-mapper/schema";

/**
 * Mengubah:
 * - markdown final (Phase 30)
 * - structured facts dari Phase 28
 *
 * menjadi RoleContent yang siap dikirim ke RoleTemplatePremium.
 */
export function buildRoleContentFromEngine(
  markdown: string | null | undefined,
  facts: Phase28FactsInput | null | undefined
): RoleContent {
  if (!markdown) {
    // fallback super defensif (harusnya gak kejadian)
    return defaultRoleContent;
  }

  // 1) parse markdown → section JSON
  const base = mapMarkdownToRoleJSON(markdown);

  // 2) convert facts v3 → MarketFacts
  const marketFacts = buildMarketFactsFromPhase28(facts);

  // 3) salary merge:
  //    - prioritas: marketFacts
  //    - fallback: base.salary dari markdown (kalau ada)
  const salaryMin = marketFacts.salaryMin ?? base.salary?.min ?? null;
  const salaryMax = marketFacts.salaryMax ?? base.salary?.max ?? null;
  const salaryRegion =
    marketFacts.region ?? base.salary?.region ?? null;

  const content: RoleContent = {
    ...base,
    marketFacts,
    salary: {
      min: salaryMin,
      max: salaryMax,
      region: salaryRegion,
    },
  };

  return content;
}
