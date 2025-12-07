// lib/programmatic/agent/role-content-loader.ts
// Loader tipis buat ambil markdown final dari orchestrator semantic loop v1

import { getRoleConfig } from "@/lib/programmatic/role-factory/RoleFactory";
import { runSemanticRewriteLoop } from "@/lib/programmatic/agent/orchestrator/orchestrator-semantic-loop-v1";
import { loadProgrammaticRoleDraft } from "@/lib/programmatic/data/load-programmatic-role-draft";

type EnrichedRoleContent = {
  markdown: string;
  diagnostics: string[];
};

export async function loadEnrichedRoleContent(
  slug: string
): Promise<EnrichedRoleContent> {
  const roleConfig = getRoleConfig(slug); // ⚠️ boleh null

  try {
    const { markdown: originalDraft, context, baselineEvaluation } =
      await loadProgrammaticRoleDraft(slug);

    if (!originalDraft || originalDraft.trim().length === 0) {
      return {
        markdown: "",
        diagnostics: ["orchestrator:empty-draft"],
      };
    }

    const useRealModel =
      process.env.OPENAI_API_KEY !== undefined &&
      process.env.ORCHESTRATOR_USE_REAL_MODEL !== "false";

    const result = await runSemanticRewriteLoop(
      originalDraft,
      {
        ...context,
        // kalau roleConfig ada pakai slug-nya, kalau nggak pakai slug argumen
        slug: roleConfig?.slug ?? slug,
        evaluation: baselineEvaluation,
      },
      {
        maxPasses: 3,
        minPasses: 1,
        useRealModel,
        debug: false,
      }
    );

    const markdown: string = result?.finalDraft ?? "";
    const diagnostics: string[] = [];

    // Add diagnostics based on result
    if (!markdown || markdown.trim().length === 0) {
      diagnostics.push("orchestrator:no-markdown");
    }
    if (result?.finalDecision) {
      diagnostics.push(`orchestrator:decision:${result.finalDecision}`);
    }
    if (result?.passes?.length) {
      diagnostics.push(`orchestrator:passes:${result.passes.length}`);
    }

    return {
      markdown,
      diagnostics,
    };
  } catch (err: any) {
    return {
      markdown: "",
      diagnostics: [`orchestrator:error:${err.message ?? "unknown"}`],
    };
  }
}
