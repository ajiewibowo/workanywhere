// lib/programmatic/block-composer/render-markdown.ts
// Phase 26 — Semantic Rewrite Engine v3
// Render final markdown from rewritten blocks

import type { ComposedBlock } from "./compose-blocks";

export type RewrittenBlock = {
  blockId: string;
  heading: string;
  content: string; // rewritten content (with or without heading)
};

export function renderMarkdownFromBlocks(blocks: RewrittenBlock[]): string {
  const chunks: string[] = [];

  blocks.forEach((block) => {
    const content = (block.content ?? "").trim();

    if (!content) {
      return;
    }

    // Jika konten belum mengandung heading, kita tambahkan heading H2.
    const hasHeading = /^#{1,3}\s/.test(content.split("\n")[0] ?? "");
    if (!hasHeading) {
      chunks.push(`## ${block.heading}`);
    }

    chunks.push(content);
    chunks.push(""); // blank line spacer
  });

  return chunks.join("\n").trim();
}

/**
 * Helper untuk merge composed blocks + hasil rewrite ke bentuk RewrittenBlock.
 */
export function mergeRewriteResults(
  composed: ComposedBlock[],
  rewriteMap: Record<string, string>
): RewrittenBlock[] {
  return composed.map((block) => {
    const rewritten = rewriteMap[block.blockId] ?? block.existingContent;
    return {
      blockId: block.blockId,
      heading: block.heading,
      content: rewritten,
    };
  });
}

