#!/usr/bin/env tsx
// cli/test-normalizer-v2-examples.ts
// Test normalizer with known noisy examples from dump14

import { normalizeRoleSlugV2 } from "../lib/programmatic/utils/normalize-role-slug";

const testCases = [
  // Parentheses content
  "(senior)-platform-engineer",
  "Software Engineer (m/f/d)",
  "Data Analyst (contract)",
  "Product Manager (india)",

  // Salary expressions
  "account-executive-$215k-ote",
  "Sales Rep $120,000",
  "Engineer 100k",
  "Manager 200k-ote",

  // ATS noise templates
  "[template]-default-template",
  "[internal]-software-engineer",
  "[job]-posting-123",

  // Punctuation
  "writer,-content-marketing",
  "engineer+designer",
  "manager|lead",
  "developer&analyst",
  "team:lead",

  // Complex cases
  "(senior)-platform-engineer-$150k-(india)",
  "writer,-content-marketing-[template]",
  "account-executive-$215k-ote-(m/f/d)",

  // Multiple dashes and separators
  "software---engineer",
  "data   analyst",
  "product__manager",

  // Clean examples (should remain unchanged)
  "software-engineer",
  "data-analyst",
  "product-manager",
];

function main() {
  console.log("=== NORMALIZER V2 TEST CASES ===\n");

  testCases.forEach((testCase, i) => {
    const result = normalizeRoleSlugV2(testCase);
    const status = testCase === result ? " UNCHANGED" : " NORMALIZED";

    console.log(`${i + 1}. ${status}`);
    console.log(`   BEFORE: ${testCase}`);
    console.log(`   AFTER : ${result}\n`);
  });

  // Test idempotency
  console.log("\n=== IDEMPOTENCY TEST ===");
  const testSlug = "(senior)-platform-engineer-$150k";
  const first = normalizeRoleSlugV2(testSlug);
  const second = normalizeRoleSlugV2(first);

  console.log(`Original: ${testSlug}`);
  console.log(`First:    ${first}`);
  console.log(`Second:   ${second}`);
  console.log(`Idempotent: ${first === second ? " PASS" : " FAIL"}\n`);

  // Test empty/invalid cases
  console.log("=== EDGE CASES ===");
  const edgeCases = ["", "   ", "123", "$$$", "---", "()", "[]"];
  edgeCases.forEach(edge => {
    const result = normalizeRoleSlugV2(edge);
    console.log(`Input: "${edge}" ’ Output: "${result}"`);
  });

  console.log("\n[NORMALIZER_V2_EXAMPLES] Done.");
}

main();
