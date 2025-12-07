// lib/programmatic/qa/qa-phase28.ts
// QA script for Phase 28 Enrichment Layer

import { runPhase28Enrichment } from "@/lib/programmatic/enrichment/phase28-orchestrator-hook";
import fs from "fs";
import path from "path";

// Hardcoded mini dataset untuk QA (aman)
const testDataset = {
  salary: { min: 70000, max: 150000, currency: "USD" },
  demandYoY: 12,
  hiringVelocity: "medium",
  techStacks: ["React", "Node.js", "TypeScript", "AWS"],
};

const testSkills = {
  core: ["JavaScript", "APIs", "System Design", "Problem Solving", "Communication"],
  related: ["Docker", "CI/CD", "SQL"],
};

const testRoles = [
  { slug: "remote-software-engineer", file: "software-engineer.md" },
  { slug: "remote-product-manager", file: "product-manager.md" },
  { slug: "remote-data-analyst", file: "data-analyst.md" },
];

const fakeModel = {
  generateText: async (params: any) => {
    // Stub LLM untuk QA deterministic
    return {
      text: () => "This is a stable LLM placeholder output for QA testing.",
    };
  },
};

async function runQA() {
  console.log("=== QA PHASE 28 START ===");

  const outDir = path.join(process.cwd(), "qa-results");
  if (!fs.existsSync(outDir)) fs.mkdirSync(outDir);

  for (const r of testRoles) {
    const sampleMarkdown = fs.readFileSync(
      path.join(process.cwd(), "lib/programmatic/qa/samples", r.file),
      "utf8"
    );

    const enriched = await runPhase28Enrichment({
      role: r.slug,
      dataset: testDataset,
      skills: testSkills,
      model: fakeModel,
      originalMarkdown: sampleMarkdown,
    });

    const outputPath = path.join(outDir, `phase28-${r.slug}.md`);
    fs.writeFileSync(outputPath, enriched.markdown);

    console.log(`Processed: ${r.slug}`);
    enriched.diagnostics.forEach((d) => console.log(" -", d));
  }

  console.log("=== QA COMPLETE ===");
}

runQA();

