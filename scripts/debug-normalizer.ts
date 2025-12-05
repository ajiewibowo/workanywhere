// scripts/debug-normalizer.ts

// 🔁 Perhatikan: semua import relatif pakai .js di ujung (ESM rule)
import { normalizeQuery, getPrimaryToken } from "../lib/programmatic/search/normalizeQuery.js";
import { getKeywordData } from "../lib/programmatic/data/keywords.js";
import { getParentCategory } from "../lib/programmatic/data/categoryMap.js";
import { generateKeywordMetadata } from "../lib/programmatic/metadata/keywordMetadata.js";

const normalizerTests = [
  "Senior Software Engineer Remote",
  "Virtual Assistant (Remote Job)",
  "No Experience Remote Work",
  "Customer Support Chat Agent",
  "Project Manager Remote Europe",
  "Frontend Developer - React Remote",
  "Python Developer (AI/ML Remote)"
];

console.log("======================================");
console.log(" NORMALIZER TESTS");
console.log("======================================");

for (const q of normalizerTests) {
  console.log("\nINPUT :", q);
  console.log("TOKENS:", normalizeQuery(q));
  console.log("PRIMARY:", getPrimaryToken(q));
}

const keywordSlugs = [
  "entry-level-remote-jobs",
  "no-experience-remote-jobs",
  "remote-virtual-assistant",
  "remote-frontend-developer",
  "remote-marketing-jobs",
  "remote-ux-ui-designer"
];

console.log("\n\n======================================");
console.log(" KEYWORD + CATEGORY LOOKUP");
console.log("======================================");

for (const slug of keywordSlugs) {
  const k = getKeywordData(slug);
  console.log("\nSLUG           :", slug);
  console.log("TITLE          :", k?.title);
  console.log("INTENT         :", k?.intent);
  console.log("PARENT CATEGORY:", getParentCategory(slug));
  console.log("PROBLEMS       :", k?.problems);
}

console.log("\n\n======================================");
console.log(" METADATA GENERATOR TEST");
console.log("======================================");

const sample = getKeywordData("remote-frontend-developer");

if (sample) {
  const meta = generateKeywordMetadata(sample);

  console.log("\nTITLE        :", meta.title);
  console.log("DESCRIPTION  :", meta.description);
  console.log("CANONICAL    :", meta.alternates?.canonical);
  console.log("OG TITLE     :", meta.openGraph?.title);
  console.log("AI SUMMARY   :", meta.other?.["data-ai-summary"]);
  console.log("AI INTENT    :", meta.other?.["data-ai-intent"]);
  console.log("AI UPDATED   :", meta.other?.["data-ai-updated"]);
}

console.log("\n\n🎉 All debug tests executed.\n");
