// lib/programmatic/agent/orchestrator/qa-orchestrator.ts
/**
 * QA TOOL — Orchestrator v3
 * Phase 23 / Step A
 *
 * Cara menjalankan:
 *    pnpm tsx lib/programmatic/agent/orchestrator/qa-orchestrator.ts
 *
 * Tujuan:
 * - Menjalankan orchestrator v3 untuk satu roleSlug
 * - Print stage per stage
 * - Memastikan FACTBLOCK stage berjalan
 * - Tidak menyentuh DB (SAFE)
 */

import { runRewriteOrchestration } from "./orchestrator-v3";

// Dummy input (bisa diganti sesuai keperluan)
const SAMPLE_CONTENT = `
# Software Engineer

## Overview
Software Engineers build, ship, and maintain applications.

## Responsibilities
- Build features
- Fix bugs
- Collaborate with team

## Skills
- JavaScript
- React
`;

async function runQA() {
  console.log("=======================================");
  console.log("🚀 QA — ORCHESTRATOR v3 (FULL PIPELINE)");
  console.log("=======================================\n");

  try {
    const result = await runRewriteOrchestration({
      slug: "software-engineer",
      sourceContent: SAMPLE_CONTENT,
      metadata: {},
      dryRun: true, // safe mode: DB skip, no external effect
    });

    // Print final output
    console.log("\n================ FINAL OUTPUT ================\n");
    console.log(result.draft ?? result.enhanced ?? "(no content)");

    // Print logs
    console.log("\n================ PIPELINE LOGS ================\n");
    for (const stage of result.meta?.logs ?? []) {
      console.log(
        `→ [${stage.stage}] ok=${stage.ok} duration=${stage.durationMs}ms cost=$${stage.costUsd}`
      );

      if (stage.reasons && stage.reasons.length > 0) {
        console.log("  reasons:", stage.reasons);
      }

      if (stage.diagnostics) {
        console.log("  diagnostics:", stage.diagnostics);
      }

      console.log(""); // spacing
    }

    // Print reasoner decision
    console.log("=============== DECISION ===============\n");
    console.log(result.reasoner);
    console.log("\nDONE ✅");

  } catch (err) {
    console.error("\n❌ ERROR running orchestrator QA:", err);
  }
}

runQA();
