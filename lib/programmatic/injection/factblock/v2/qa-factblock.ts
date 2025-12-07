/**
 * QA Tool — FactBlock v2
 * Phase 23 — STEP 4
 *
 * Cara pakai:
 *  pnpm tsx lib/programmatic/injection/factblock/v2/qa-factblock.ts
 *
 * Output:
 * - factblock markdown
 * - diagnostics (salary source, demand source, missing data)
 * - inserted preview
 */

import { generateFactBlockV2 } from "./factblock-generator";
import { insertFactBlock, hasExistingFactBlock } from "./factblock-inserter";
import { applyFactBlockV2 } from "./factblock-runner";

// Dummy content untuk test penyisipan
const SAMPLE_CONTENT = `
# Software Engineer

## Overview

Software Engineers build and maintain applications...

## Responsibilities

- Build features
- Write tests

## Skills

- JavaScript
- TypeScript
`;

function runQA(roleSlug: string) {
  console.log("=================================================");
  console.log(`ROLE: ${roleSlug}`);
  console.log("=================================================\n");

  // 1) Generate block
  const result = generateFactBlockV2(roleSlug);
  console.log("📌 Generated FactBlock Markdown:\n");
  console.log(result.markdown);
  console.log("\n📌 Diagnostics:");
  console.log(result.diagnostics);

  // 2) Test insert into content
  console.log("\n📌 Testing insert into sample content...\n");
  const inserted = insertFactBlock(SAMPLE_CONTENT, result.markdown);
  console.log(inserted);

  // 3) Test idempotency
  console.log("\n📌 Testing idempotency...");
  const second = insertFactBlock(inserted, result.markdown);
  const same = second === inserted;
  console.log("Idempotent?", same);

  // 4) Test runner wrapper
  console.log("\n📌 Testing applyFactBlockV2 wrapper...");
  const wrapped = applyFactBlockV2(SAMPLE_CONTENT, { roleSlug });
  console.log(wrapped);
}

console.log("\n========== FACTBLOCK QA RUNNER ==========\n");

// Uji tiga role sekaligus
["software-engineer", "product-manager", "ux-designer"].forEach(role =>
  runQA(role)
);

