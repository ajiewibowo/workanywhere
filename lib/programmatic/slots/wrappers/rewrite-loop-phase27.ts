// lib/programmatic/slots/wrappers/rewrite-loop-phase27.ts

import { runSemanticRewriteLoop } from "@/lib/programmatic/agent/orchestrator/orchestrator-semantic-loop-v1";
import { loadProgrammaticRoleDraft } from "@/lib/programmatic/data/load-programmatic-role-draft";
import { getRoleConfig } from "@/lib/programmatic/role-factory/RoleFactory";

// Store roleSlug in module-level variable for Phase 27
// This is a workaround since runPhase27Loop only accepts inputDraft
let currentRoleSlug: string | null = null;

export function setPhase27RoleSlug(slug: string) {
  currentRoleSlug = slug;
}

export async function runPhase27Loop(
  inputDraft: string
): Promise<{ finalDraft: string }> {
  // Use stored roleSlug or try to extract from context
  const roleSlug = currentRoleSlug || "unknown-role";
  
  const draftResult = await loadProgrammaticRoleDraft(roleSlug);
  const context = {
    ...draftResult.context,
    evaluation: draftResult.baselineEvaluation,
  };

  const roleConfig = getRoleConfig(roleSlug);
  const useRealModel =
    process.env.OPENAI_API_KEY !== undefined &&
    process.env.ORCHESTRATOR_USE_REAL_MODEL !== "false";

  const result = await runSemanticRewriteLoop(
    inputDraft,
    {
      ...context,
      slug: roleConfig?.slug ?? roleSlug,
    },
    {
      maxPasses: 3,
      minPasses: 1,
      useRealModel,
      debug: false,
    }
  );

  return {
    finalDraft: result.finalDraft || inputDraft,
  };
}
