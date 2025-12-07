// lib/programmatic/rewrite/semantic-rewrite-v3.ts
// Phase 26 — Semantic Rewrite Engine v3
// High-level semantic rewrite using layout + evaluator + planner + composer

import { extractSemanticMap } from "./semantic-map";
import { buildRewritePlan } from "./rewrite-planner";
import { composeBlocksFromLayout } from "../block-composer/compose-blocks";
import {
  mergeRewriteResults,
  renderMarkdownFromBlocks,
} from "../block-composer/render-markdown";

import type { SemanticMap } from "./semantic-map";

export type ModelCallFn = (args: {
  system: string;
  user: string;
}) => Promise<string>;

export type SemanticRewriteV3Result = {
  ok: boolean;
  content: string;
  semanticMap: SemanticMap;
  diagnostics: string[];
};

/**
 * Semantic rewrite v3:
 * - build semantic map
 * - build rewrite plan
 * - compose blocks
 * - call model per-block berdasarkan action
 * - render markdown final
 */
export async function semanticRewriteV3(options: {
  originalContent: string;
  evaluation: any;
  layout: any;
  callModel: ModelCallFn;
}): Promise<SemanticRewriteV3Result> {
  const { originalContent, evaluation, layout, callModel } = options;
  const diagnostics: string[] = [];

  // 1) Build semantic map
  const semanticMap = extractSemanticMap(evaluation, layout);
  diagnostics.push(...semanticMap.diagnostics);

  // 2) Build rewrite plan
  const plan = buildRewritePlan({ semanticMap, layout });
  diagnostics.push(...plan.diagnostics);

  // 3) Compose blocks from layout + original content
  const composedBlocks = composeBlocksFromLayout({
    originalContent,
    layout,
  });

  if (!composedBlocks.length) {
    diagnostics.push("NO_COMPOSED_BLOCKS");
    return {
      ok: false,
      content: originalContent,
      semanticMap,
      diagnostics,
    };
  }

  // 4) Execute rewrite per-block
  const rewriteMap: Record<string, string> = {};

  for (const blockPlan of plan.blocks) {
    const block = composedBlocks.find((b) => b.blockId === blockPlan.blockId);

    if (!block) {
      diagnostics.push(`BLOCK_NOT_FOUND_IN_COMPOSED:${blockPlan.blockId}`);
      continue;
    }

    const baseContent = block.existingContent || "";
    let finalContent = baseContent;

    try {
      if (blockPlan.action === "keep") {
        // no-op
        diagnostics.push(`BLOCK_KEEP:${blockPlan.blockId}`);
      } else if (blockPlan.action === "enhance") {
        const prompt = buildEnhancePrompt(block, evaluation);
        const rewritten = await callModel(prompt);
        finalContent = rewritten || baseContent;
        diagnostics.push(`BLOCK_ENHANCE:${blockPlan.blockId}`);
      } else if (blockPlan.action === "full-rewrite") {
        const prompt = buildFullRewritePrompt(block, evaluation);
        const rewritten = await callModel(prompt);
        finalContent = rewritten || baseContent;
        diagnostics.push(`BLOCK_FULL_REWRITE:${blockPlan.blockId}`);
      } else if (blockPlan.action === "generate") {
        const prompt = buildGeneratePrompt(block, evaluation);
        const rewritten = await callModel(prompt);
        finalContent = rewritten || baseContent;
        diagnostics.push(`BLOCK_GENERATE:${blockPlan.blockId}`);
      }
    } catch (error) {
      diagnostics.push(`BLOCK_REWRITE_ERROR:${blockPlan.blockId}`);
      // fallback: keep original content
      finalContent = baseContent;
    }

    rewriteMap[blockPlan.blockId] = finalContent;
  }

  // 5) Merge results + render markdown
  const mergedBlocks = mergeRewriteResults(composedBlocks, rewriteMap);
  const finalMarkdown = renderMarkdownFromBlocks(mergedBlocks);

  return {
    ok: true,
    content: finalMarkdown || originalContent,
    semanticMap,
    diagnostics,
  };
}

// ---------- Prompt Builders (simple, deterministic-ish) ----------

function buildEnhancePrompt(block: {
  blockId: string;
  heading: string;
  existingContent: string;
}, evaluation: any): { system: string; user: string } {
  const system = `
You are a precise SEO content editor for a remote jobs site.
Improve clarity, structure, and micro-SEO for this specific section ONLY.
Do NOT change the role meaning. Do NOT add unrelated content.
Return ONLY markdown for this section.
`.trim();

  const user = `
SECTION_HEADING: ${block.heading}
ROLE_SECTION_ID: ${block.blockId}

EVALUATION_FLAGS: ${JSON.stringify(evaluation?.flags ?? [])}
EVALUATION_SCORES: ${JSON.stringify({
    clarity_score: evaluation?.clarity_score ?? 0,
    structure_score: evaluation?.structure_score ?? 0,
    factual_depth_score: evaluation?.factual_depth_score ?? 0,
  })}

CURRENT_SECTION_MARKDOWN:

---
${block.existingContent}
---
`.trim();

  return { system, user };
}

function buildFullRewritePrompt(block: {
  blockId: string;
  heading: string;
  existingContent: string;
}, evaluation: any): { system: string; user: string } {
  const system = `
You are rewriting this section from scratch for a remote job role page.
Keep the meaning of the role consistent, but make the section clearer, better structured, and more SEO-friendly.
Do NOT talk about salary unless it is already implied.
Return ONLY markdown for this section.
`.trim();

  const user = `
SECTION_HEADING: ${block.heading}
ROLE_SECTION_ID: ${block.blockId}

EVALUATION_FLAGS: ${JSON.stringify(evaluation?.flags ?? [])}

EXISTING_SECTION_MARKDOWN (as reference, can be discarded):

---
${block.existingContent}
---
`.trim();

  return { system, user };
}

function buildGeneratePrompt(block: {
  blockId: string;
  heading: string;
  existingContent: string;
}, evaluation: any): { system: string; user: string } {
  const system = `
You are generating a NEW missing section for a remote job role page.
Follow the section heading and keep it concise, factual, and SEO-friendly.
Do NOT invent company-specific details.
Return ONLY markdown for this section.
`.trim();

  const user = `
MISSING_SECTION_HEADING: ${block.heading}
ROLE_SECTION_ID: ${block.blockId}

EVALUATION_FLAGS: ${JSON.stringify(evaluation?.flags ?? [])}

CONTEXT_NOTE:
- This section is missing or extremely weak based on the evaluator.
`.trim();

  return { system, user };
}

