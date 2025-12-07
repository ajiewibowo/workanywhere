// lib/programmatic/block-composer/compose-blocks.ts
// Phase 26 — Semantic Rewrite Engine v3
// Compose logical blocks from layout + existing markdown content

export type ComposedBlock = {
  blockId: string;
  heading: string;
  existingContent: string;
};

/**
 * Map blockId → default heading text used in markdown.
 * Bisa di-extend nanti tanpa breaking change.
 */
function getDefaultHeadingForBlock(blockId: string): string {
  switch (blockId) {
    case "overview":
      return "Overview";
    case "key-insights":
    case "key_insights":
      return "Key Insights";
    case "responsibilities":
      return "Responsibilities";
    case "skills":
      return "Skills";
    case "faq":
      return "FAQ";
    default:
      // fallback: Title Case dari blockId
      return blockId
        .replace(/[-_]+/g, " ")
        .replace(/\b\w/g, (m) => m.toUpperCase());
  }
}

/**
 * Ambil isi section markdown berdasarkan heading H2 (## Heading).
 */
function extractSectionByHeading(
  markdown: string,
  heading: string
): string {
  const lines = markdown.split("\n");
  const target = `## ${heading}`;
  let inSection = false;
  const buffer: string[] = [];

  for (const line of lines) {
    if (line.startsWith("## ") && line.trim() === target) {
      inSection = true;
      // simpan heading juga sebagai bagian dari content
      buffer.push(line);
      continue;
    }

    if (inSection) {
      if (line.startsWith("## ") && line.trim() !== target) {
        // next section mulai → stop
        break;
      }
      buffer.push(line);
    }
  }

  return buffer.join("\n").trim();
}

/**
 * Compose blocks dari layout + markdown lama.
 */
export function composeBlocksFromLayout(options: {
  originalContent: string;
  layout: any;
}): ComposedBlock[] {
  const { originalContent, layout } = options;
  const blocks: ComposedBlock[] = [];

  const layoutBlocks = Array.isArray(layout?.blocks) ? layout.blocks : [];

  layoutBlocks.forEach((b: any) => {
    const blockId = String(b.id ?? b.type ?? "unknown");
    const heading = b.title ?? getDefaultHeadingForBlock(blockId);
    const existingContent =
      extractSectionByHeading(originalContent, heading) || "";

    blocks.push({
      blockId,
      heading,
      existingContent,
    });
  });

  return blocks;
}

