// lib/programmatic/agent/evaluator/qa-evaluator-v2.ts
/**
 * QA Runner — Evaluator v2
 * Phase 24 — STEP 4
 *
 * Tujuan:
 * - Pastikan evaluator-v2 JSON valid
 * - LLM scoring stabil
 * - Flags dan reasons muncul sesuai konteks
 * - Tidak crash saat memproses halaman panjang
 */

import { evaluateRewriteV2 } from "./evaluator-v2";

const samples = [
  {
    role: "software-engineer",
    original: `
# Software Engineer

Software Engineers build reliable applications...
`,
    rewritten: `
# Software Engineer

## Overview
Software Engineers build and maintain complex software systems.

## Responsibilities
- Build features
- Fix bugs

## Skills
- JavaScript
- TypeScript
`
  },

  {
    role: "product-manager",
    original: `
# Product Manager
PMs help define product direction.
`,
    rewritten: `
# Product Manager

## Overview
PMs define the strategy, roadmap, and execution plan.

## Responsibilities
- Roadmap planning
- Stakeholder meetings

## Skills
- Communication
- Prioritization
`
  },

  {
    role: "ux-designer",
    original: `
# UX Designer
Responsible for user experience.
`,
    rewritten: `
# UX Designer

## Overview
UX Designers improve user experience through research & prototyping.

## Responsibilities
- Wireframes
- Research

## Skills
- Figma
- User research
`
  }
];

async function run() {
  console.log("========================================");
  console.log("🚀 QA — Evaluator v2 Engine");
  console.log("========================================");

  for (const s of samples) {
    console.log("\n----------------------------------------");
    console.log(`ROLE: ${s.role}`);
    console.log("----------------------------------------\n");

    try {
      const result = await evaluateRewriteV2(s.original, s.rewritten);

      console.log("Scores:");
      console.log(result);

      console.log("\nFlags:", result.flags);
      console.log("Reasons:", result.reasons);
      console.log("----------------------------------------");
    } catch (e: any) {
      console.error("❌ ERROR:", e);
    }
  }

  console.log("\nDONE ✅");
}

run();
