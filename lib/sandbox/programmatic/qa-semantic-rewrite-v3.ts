// lib/sandbox/programmatic/qa-semantic-rewrite-v3.ts
// QA script untuk Semantic Rewrite Engine v3 (Phase 26)
// Jalankan dengan: pnpm tsx lib/sandbox/programmatic/qa-semantic-rewrite-v3.ts

import {
    semanticRewriteV3,
    type ModelCallFn,
  } from "@/lib/programmatic/rewrite/semantic-rewrite-v3";
  
  async function run() {
    // --- Sample original content (role page markdown) ---
    const originalContent = `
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
  
    // --- Sample evaluation (Evaluator v2 output-like) ---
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
  
    // --- Sample layout (mirroring Layout Engine v1 style) ---
    const layout = {
      blocks: [
        { id: "overview", title: "Overview", required: true },
        { id: "key-insights", title: "Key Insights for Remote Software Engineer", required: true },
        { id: "responsibilities", title: "Responsibilities", required: true },
        { id: "skills", title: "Skills", required: true },
        { id: "faq", title: "FAQ", required: false },
      ],
    };
  
    // --- Mock model caller (NO real API call) ---
    const mockCallModel: ModelCallFn = async ({ system, user }) => {
      // Simple placeholder behavior for QA:
      if (user.includes("MISSING_SECTION_HEADING")) {
        return `Generated section based on heading and evaluator flags.\n\n- This is mock generated content.`;
      }
  
      if (user.includes("EXISTING_SECTION_MARKDOWN")) {
        return `Rewritten section with better structure and clarity (MOCK).\n\n${user.slice(
          0,
          200
        )}...`;
      }
  
      return `Enhanced section (MOCK) based on:\n\n${user.slice(0, 200)}...`;
    };
  
    console.log("▶ Running semanticRewriteV3 QA...");
    const result = await semanticRewriteV3({
      originalContent,
      evaluation,
      layout,
      callModel: mockCallModel,
    });
  
    console.log("\n=== Semantic Map & Diagnostics ===");
    console.dir(
      {
        semanticMap: result.semanticMap,
        diagnostics: result.diagnostics,
      },
      { depth: 5 }
    );
  
    console.log("\n=== Final Rewritten Content (Preview) ===\n");
    console.log(result.content);
    console.log("\n=== END ===");
  }
  
  run().catch((err) => {
    console.error("QA semantic rewrite v3 FAILED:", err);
    process.exit(1);
  });
  