// lib/programmatic/qa/qa-phase28-real-v2.ts
// QA Real Roles on full WA.pro content

import fs from "fs";
import path from "path";

import { loadRealRoleMarkdown } from "./load-role-content";
import { runPhase28Enrichment } from "@/lib/programmatic/enrichment/phase28-orchestrator-hook";

// Real slugs batch 1 (aman untuk test)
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

const OUT = path.join(process.cwd(), "qa-results", "phase28-real-v2");

// Placeholder dataset (replace with real enrichment dataset later)
const dataset = {
  salary: { min: 70000, max: 150000, currency: "USD" },
  demandYoY: 14,
  hiringVelocity: "medium",
  techStacks: ["React", "Node.js", "TypeScript", "AWS", "PostgreSQL"],
};

const skills = {
  core: ["Communication", "API Design", "System Thinking", "Debugging", "Collaboration"],
  related: ["CI/CD", "SQL", "Cloud Infrastructure"],
};

// Real model adapter (using orchestrator model pattern)
// Creates adapter compatible with Phase 28 enrichment hook
function createModelAdapter() {
  return {
    async generateText(params: {
      model: string;
      max_tokens: number;
      temperature: number;
      messages: Array<{ role: string; content: string }>;
    }) {
      const apiKey = process.env.OPENAI_API_KEY;
      if (!apiKey) {
        throw new Error("OPENAI_API_KEY is not set");
      }

      const systemMsg = params.messages.find((m) => m.role === "system")?.content || "";
      const userMsg = params.messages.find((m) => m.role === "user")?.content || "";

      const response = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: params.model || "gpt-4o-mini",
          temperature: params.temperature ?? 0.2,
          max_tokens: params.max_tokens ?? 800,
          messages: [
            { role: "system", content: systemMsg },
            { role: "user", content: userMsg },
          ],
        }),
      });

      if (!response.ok) {
        throw new Error(`OpenAI API error: ${response.status}`);
      }

      const json = (await response.json()) as {
        choices?: Array<{ message?: { content?: string } }>;
      };

      const content = json.choices?.[0]?.message?.content ?? "";

      return {
        text: () => content,
      };
    },
  };
}

async function run() {
  console.log("=== QA Phase 28 REAL ROLE (V2) START ===");

  if (!fs.existsSync(OUT)) fs.mkdirSync(OUT, { recursive: true });

  const model = createModelAdapter(); // THIS uses actual orchestrator LLM

  for (const slug of slugs) {
    const loaded = await loadRealRoleMarkdown(slug);

    const enriched = await runPhase28Enrichment({
      role: slug,
      dataset,
      skills,
      model,
      originalMarkdown: loaded.markdown,
    });

    // Save output
    const outPath = path.join(OUT, `${slug}.md`);
    fs.writeFileSync(outPath, enriched.markdown);

    console.log(`\n[${slug}]`);
    loaded.diagnostics.forEach((d) => console.log(" -", d));
    enriched.diagnostics.forEach((d) => console.log(" -", d));
  }

  console.log("\n=== QA Phase 28 REAL ROLE (V2) COMPLETE ===\n");
}

run();

