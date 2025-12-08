// lib/programmatic/qa/qa-phase29.ts

import fs from "fs";
import path from "path";
import { loadRealRoleMarkdown } from "./load-role-content";
import { runPhase29InternalLinks } from "@/lib/programmatic/enrichment/phase29-orchestrator-hook";

const slugs = [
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

const OUT = path.join(process.cwd(), "qa-results", "phase29");

async function run() {
  try {
    console.log("=== QA Phase 29 START ===");

    if (!fs.existsSync(OUT)) fs.mkdirSync(OUT, { recursive: true });

    for (const slug of slugs) {
      const role = await loadRealRoleMarkdown(slug);

      const enriched = runPhase29InternalLinks({
        slug,
        originalMarkdown: role.markdown,
      });

      const outPath = path.join(OUT, `${slug}.md`);
      fs.writeFileSync(outPath, enriched.markdown);

      console.log(`\n[${slug}]`);
      role.diagnostics.forEach((d) => console.log(" -", d));
      enriched.diagnostics.forEach((d) => console.log(" -", d));
    }

    console.log("\n=== QA Phase 29 COMPLETE ===\n");
  } catch (err: any) {
    console.error("Error running QA Phase 29:", err);
    process.exit(1);
  }
}

run();
