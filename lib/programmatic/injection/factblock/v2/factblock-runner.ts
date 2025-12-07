/**
 * FactBlock v2 — Orchestrator Runner (Integration Wrapper)
 * Phase 23 — STEP 3
 *
 * PURE FUNCTION — NO SIDE EFFECTS
 *
 * Tujuan:
 * - Menggabungkan generator + inserter
 * - Menentukan apakah FactBlock perlu disisipkan
 * - Siap dipanggil orchestrator tanpa modifikasi pipeline besar
 */

import { generateFactBlockV2 } from "./factblock-generator";
import { insertFactBlock, hasExistingFactBlock } from "./factblock-inserter";

export type ApplyFactBlockOptions = {
  roleSlug: string;
  metadata?: Record<string, any>;
  force?: boolean; // override jika perlu dipaksa
};

export function applyFactBlockV2(
  content: string,
  opts: ApplyFactBlockOptions
): { content: string; diagnostics: any } {
  const { roleSlug, force = false } = opts;

  // 1) Jika factblock sudah ada dan tidak di-force → return original saja
  const alreadyExists = hasExistingFactBlock(content);
  if (alreadyExists && !force) {
    return {
      content,
      diagnostics: {
        inserted: false,
        reason: "factblock_exists",
      },
    };
  }

  // 2) Generate factblock baru
  const factblock = generateFactBlockV2(roleSlug);

  // 3) Sisipkan factblock ke konten
  const newContent = insertFactBlock(content, factblock.markdown);

  return {
    content: newContent,
    diagnostics: {
      inserted: true,
      reason: alreadyExists ? "force_insert" : "auto_insert",
      generatorDiagnostics: factblock.diagnostics,
    },
  };
}

