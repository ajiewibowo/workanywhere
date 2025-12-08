// lib/programmatic/qa/qa-style-phase30.ts
// Phase 30 — SIMPLE STYLE QA RUNNER (v1)
// Cek: skor sebelum & sesudah style-fix, simpan hasil ke JSON

import fs from "fs";
import path from "path";
import { fixStyle } from "../style/style-fixer";
import { evaluateStyle } from "../style/style-evaluator";

const ROLES = [
  "software-engineer",
  "customer-support",
  "product-manager",
];

function loadDump(slug: string) {
  const dumpPath = path.join(
    process.cwd(),
    "lib/programmatic/agent/orchestrator/dump",
    `dump-${slug}.json`
  );

  if (!fs.existsSync(dumpPath)) {
    throw new Error(`Missing dump file: ${dumpPath}`);
  }

  const dump = JSON.parse(fs.readFileSync(dumpPath, "utf8"));

  return {
    before: dump.markdown_before_fix ?? "",
  };
}

async function runPhase30QA(slug: string) {
  console.log("\n============================================");
  console.log(`🔍 ROLE: ${slug}`);
  console.log("============================================\n");

  const { before } = loadDump(slug);

  // Kalau sebelum-fix kosong, ga usah maksa
  if (!before || before.trim().length === 0) {
    console.log("⚠️  BEFORE markdown empty, skip fix.");
    return;
  }

  // 1) Evaluate BEFORE
  const evalBefore = await evaluateStyle({ markdown: before });

  console.log("📊 BEFORE FIX:");
  console.log(evalBefore);

  // 2) Run FIXER
  const fixResult = await fixStyle({
    markdown: before,
    evaluation: evalBefore,
    debug: false,
  });

  console.log("\n🛠 FIX RESULT:");
  console.log(fixResult.diagnostics);

  const after = fixResult.fixedMarkdown || before;

  // 3) Evaluate AFTER
  const evalAfter = await evaluateStyle({ markdown: after });

  console.log("\n📈 AFTER FIX:");
  console.log(evalAfter);

  // 4) Simpan hasil QA ke file
  const qaOutDir = path.join(
    process.cwd(),
    "lib/programmatic/qa/output"
  );

  if (!fs.existsSync(qaOutDir)) {
    fs.mkdirSync(qaOutDir, { recursive: true });
  }

  const outPath = path.join(qaOutDir, `qa-style-${slug}.json`);

  fs.writeFileSync(
    outPath,
    JSON.stringify(
      {
        slug,
        fix_applied: fixResult.applied,
        diagnostics: fixResult.diagnostics,
        before,
        after_fixed: after,
        evaluation_before: evalBefore,
        evaluation_after: evalAfter,
      },
      null,
      2
    )
  );

  console.log(`\n📦 Saved QA result → ${outPath}`);
}

async function runAll() {
  console.log("\n\n🚀 QA RUNNER — PHASE 30 (Style Governance)\n");

  for (const slug of ROLES) {
    await runPhase30QA(slug);
  }

  console.log("\n✨ DONE — Phase 30 QA complete.\n");
}

if (require.main === module) {
  runAll();
}
