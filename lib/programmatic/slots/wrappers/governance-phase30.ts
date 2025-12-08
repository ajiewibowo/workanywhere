// lib/programmatic/slots/wrappers/governance-phase30.ts

import { runStyleGovernanceHook } from "@/lib/programmatic/style/style-orchestrator-hook";

export async function runPhase30Governance(
  finalDraft: string
): Promise<{ markdown: string }> {
  const result = await runStyleGovernanceHook(finalDraft, {
    debug: false,
  });

  return {
    markdown: result.markdown || finalDraft,
  };
}
