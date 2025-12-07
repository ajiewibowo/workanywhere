// lib/sandbox/programmatic/qa-orchestrator-semantic-v3.ts
// QA script untuk Orchestrator Semantic v3 (SAFE)
// Jalankan dengan:
// pnpm tsx lib/sandbox/programmatic/qa-orchestrator-semantic-v3.ts

import { runSemanticOrchestration } from "@/lib/programmatic/agent/orchestrator/orchestrator-semantic-v3";

async function run() {
  // --- Sample role meta ---
  const slug = "remote-software-engineer";

  // --- Sample source content (bisa diganti nanti pakai loader bener) ---
  const sourceContent = `
# Remote Software Engineer

## Overview
As a Remote Software Engineer, you will work with distributed teams to build and maintain web applications for global clients.

## Skills
- JavaScript / TypeScript
- React
- Node.js
- Remote communication

## FAQ
**Is this role fully remote?**
Yes, this is a fully remote position with async-first culture.
`.trim();

  // --- Optional: mock evaluation mirip Evaluator v2 output ---
  const evaluation = {
    clarity_score: 5.2,
    structure_score: 5.5,
    factual_depth_score: 5.0,
    seo_score: 6.0,
    alignment_score: 7.0,
    overall_score: 5.9,
    flags: ["missing_key_insights", "missing_responsibilities"],
    reasons: ["Key insights missing", "Responsibilities not clearly described"],
  };

  console.log("▶ Running runSemanticOrchestration (mock mode)...");
  const result = await runSemanticOrchestration({
    slug,
    sourceContent,
    evaluation,
  });

  console.log("\n=== META ===");
  console.dir(
    {
      slug: result.slug,
      ok: result.ok,
      durationMs: result.meta.durationMs,
    },
    { depth: 4 }
  );

  console.log("\n=== LOGS ===");
  console.dir(result.logs, { depth: 5 });

  console.log("\n=== Semantic Map ===");
  console.dir(result.semanticMap, { depth: 5 });

  console.log("\n=== Semantic Diagnostics ===");
  console.dir(result.semanticDiagnostics, { depth: 5 });

  console.log("\n=== Draft (Semantic Rewrite v3 Preview) ===\n");
  console.log(result.draft);
  console.log("\n=== END ===");
}

run().catch((err) => {
  console.error("QA orchestrator semantic v3 FAILED:", err);
  process.exit(1);
});
