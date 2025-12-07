// lib/programmatic/qa/qa-phase28-real.ts
// Phase 28 Real-World QA Runner (10–20 real roles)

import fs from "fs";
import path from "path";
import { runPhase28Enrichment } from "@/lib/programmatic/enrichment/phase28-orchestrator-hook";

// 1) REAL-WORLD SLUGS (Batch 1 – aman)
const realRoles = [
  "remote-software-engineer",
  "remote-frontend-engineer",
  "remote-backend-engineer",
  "remote-fullstack-engineer",
  "remote-devops-engineer",
  "remote-data-analyst",
  "remote-data-engineer",
  "remote-product-manager",
  "remote-ux-designer",
  "remote-customer-support",
];

const OUT_DIR = path.join(process.cwd(), "qa-results", "phase28-real");

// ---------------------------------------------------------------------
// Replace this with real content loader (we use temporary placeholder)
// ---------------------------------------------------------------------
function loadRoleMarkdown(slug: string): string {
  // TEMP loader → in WA.pro, this should come from enriched role content
  // For now, we load from sandbox samples fallback if exists
  const samplePath = path.join(
    process.cwd(),
    "lib/programmatic/qa/samples",
    slug + ".md"
  );

  if (fs.existsSync(samplePath)) {
    return fs.readFileSync(samplePath, "utf8");
  }

  // fallback minimal markdown (safe)
  return `
## Overview
Base content unavailable.

## Skills
Base skills unavailable.

## FAQ
Q: Example?
A: Placeholder.
`.trim();
}

// ---------------------------------------------------------------------
// Placeholder model (safe deterministic LLM adapter)
// Replace with real orchestrator model injection later.
// ---------------------------------------------------------------------
const model = {
  async generateText({ messages }: { messages: any[] }) {
    return {
      text: () =>
        "This is a placeholder model output for QA. Replace with real model in orchestrator.",
    };
  },
};

// ---------------------------------------------------------------------

async function run() {
  console.log("=== QA Phase 28 (REAL ROLES) START ===");

  if (!fs.existsSync(OUT_DIR)) fs.mkdirSync(OUT_DIR, { recursive: true });

  // Dummy dataset (REAL DATA LONG TERM)
  const dataset = {
    salary: { min: 70000, max: 150000, currency: "USD" },
    demandYoY: 10,
    hiringVelocity: "medium",
    techStacks: ["React", "Node.js", "TypeScript", "AWS", "PostgreSQL"],
  };

  const skills = {
    core: ["Communication", "Problem Solving", "API Design", "Debugging", "Collaboration"],
    related: ["CI/CD", "SQL", "Cloud Services"],
  };

  for (const slug of realRoles) {
    const originalMarkdown = loadRoleMarkdown(slug);

    const enriched = await runPhase28Enrichment({
      role: slug,
      dataset,
      skills,
      model,
      originalMarkdown,
    });

    // Save output
    const outPath = path.join(OUT_DIR, `${slug}.md`);
    fs.writeFileSync(outPath, enriched.markdown);

    // Show diagnostics
    console.log(`\n[${slug}]`);
    enriched.diagnostics.forEach((d) => console.log(" -", d));
  }

  console.log("\n=== QA PHASE 28 (REAL ROLES) COMPLETE ===\n");
}

run();
