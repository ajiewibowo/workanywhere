/**
 * FactBlock v2 — Placement & Idempotency Engine
 * Phase 23 — STEP 2
 *
 * PURE FUNCTION — NO SIDE EFFECTS
 *
 * Rules:
 * - Sisipkan FactBlock setelah section "Overview"
 * - Jangan sisipkan jika FactBlock v2 sudah ada
 */

const FACTBLOCK_MARKER = "## Key Insights for";

/**
 * Cek apakah FactBlock sudah ada dalam konten.
 */
export function hasExistingFactBlock(content: string): boolean {
  return content.includes(FACTBLOCK_MARKER);
}

/**
 * Sisipkan FactBlock setelah "## Overview"
 */
export function insertFactBlock(content: string, factBlockMarkdown: string): string {
  // Idempotency guard
  if (hasExistingFactBlock(content)) {
    return content; // skip insert, block sudah ada
  }

  const lines = content.split("\n");
  const newLines: string[] = [];

  let inserted = false;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];

    newLines.push(line);

    // Temukan heading Overview
    if (!inserted && /^##\s+Overview/i.test(line.trim())) {
      // Tambahkan FactBlock setelah Overview
      newLines.push("");
      newLines.push(factBlockMarkdown.trim());
      newLines.push("");
      inserted = true;
    }
  }

  // Jika tidak ada Overview, fallback: prepend setelah H1
  if (!inserted) {
    const fallbackContent = content.replace(
      /^#\s+.+/m,
      match => `${match}\n\n${factBlockMarkdown.trim()}\n`
    );
    return fallbackContent;
  }

  return newLines.join("\n");
}

