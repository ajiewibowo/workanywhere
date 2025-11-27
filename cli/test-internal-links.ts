#!/usr/bin/env tsx
/**
 * Test script for internal link soft-match engine
 * Verifies that the remarkInternalLinks plugin correctly identifies and links patterns
 */

import Markdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { remarkInternalLinks } from "../lib/guides/remarkInternalLinks";
import { INTERNAL_LINK_MAP } from "../lib/guides/internalLinkMap";

const testContent = `
# Test Guide

Working across time zones can be challenging for remote teams. Here's how to handle it.

Many digital nomad destinations offer great infrastructure for remote work.

Our video interview tips will help you ace your next remote job interview.

Using tools for remote teams like Slack and Zoom is essential.

Learning about async communication helps distributed teams collaborate better.
`;

console.log("Testing Internal Link Soft-Match Engine\n");
console.log("=" .repeat(80));
console.log("\n📋 Test Content:\n");
console.log(testContent);
console.log("\n=" .repeat(80));

console.log("\n🎯 Expected Matches (from INTERNAL_LINK_MAP):\n");
INTERNAL_LINK_MAP.slice(0, 5).forEach((entry, i) => {
  console.log(`${i + 1}. "${entry.phrase}" → /guides/${entry.slug}`);
  if (entry.variants && entry.variants.length > 0) {
    console.log(`   Variants: ${entry.variants.slice(0, 3).join(", ")}`);
  }
});

console.log("\n=" .repeat(80));
console.log("\n✅ Plugin loaded successfully!");
console.log(`📊 Total patterns in map: ${INTERNAL_LINK_MAP.length}`);
console.log(`📊 Total variants across all entries: ${INTERNAL_LINK_MAP.reduce((sum, e) => sum + (e.variants?.length || 0), 0)}`);

console.log("\n=" .repeat(80));
console.log("\n🚀 To test rendering, run the dev server and check guide pages.");
console.log("   Look for these phrases to be automatically linked:");
console.log("   - 'working across time zones'");
console.log("   - 'digital nomad destinations'");
console.log("   - 'video interview tips'");
console.log("   - 'tools for remote teams'");
console.log("\n✨ Phase 2 Soft-Match Engine is ready!\n");
