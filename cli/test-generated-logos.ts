// Test script to verify generated SVG logos
// Run with: npx tsx scripts/test-generated-logos.ts

import { getCompanyLogoUrl } from "@/lib/media/logo";

async function testGeneratedLogos() {
  console.log("🧪 Testing Generated SVG Logo Fallback\n");

  // Test 1: Company with name but no valid domain
  console.log("Test 1: Company with name, no valid domain");
  const result1 = await getCompanyLogoUrl("invalid-domain-123", null, "Ashby");
  console.log(`  Source: ${result1.source}`);
  console.log(`  URL starts with data:image/svg+xml: ${result1.url?.startsWith("data:image/svg+xml;base64,")}`);
  console.log(`  URL length: ${result1.url?.length}\n`);

  // Test 2: Company with multi-word name
  console.log("Test 2: Multi-word company name");
  const result2 = await getCompanyLogoUrl("blocked.linkedin.com", null, "Proxify AB");
  console.log(`  Source: ${result2.source}`);
  console.log(`  URL starts with data:image/svg+xml: ${result2.url?.startsWith("data:image/svg+xml;base64,")}`);

  // Decode and show initials
  if (result2.url?.startsWith("data:image/svg+xml;base64,")) {
    const base64 = result2.url.split("base64,")[1];
    const svg = Buffer.from(base64, "base64").toString("utf8");
    const initialsMatch = svg.match(/<text[^>]*>([^<]+)<\/text>/);
    console.log(`  Initials: ${initialsMatch?.[1] || "N/A"}\n`);
  }

  // Test 3: Single word company name
  console.log("Test 3: Single-word company name");
  const result3 = await getCompanyLogoUrl("blocked.linkedin.com", null, "inBeat Agency");
  console.log(`  Source: ${result3.source}`);
  if (result3.url?.startsWith("data:image/svg+xml;base64,")) {
    const base64 = result3.url.split("base64,")[1];
    const svg = Buffer.from(base64, "base64").toString("utf8");
    const initialsMatch = svg.match(/<text[^>]*>([^<]+)<\/text>/);
    console.log(`  Initials: ${initialsMatch?.[1] || "N/A"}`);
    const colorMatch = svg.match(/stop-color="([^"]+)"/);
    console.log(`  Color: ${colorMatch?.[1] || "N/A"}\n`);
  }

  // Test 4: Verify different names get different colors
  console.log("Test 4: Different companies get different colors");
  const companies = ["Ashby", "Proxify AB", "inBeat Agency", "Upward Pathway"];
  const colors: string[] = [];

  for (const name of companies) {
    const result = await getCompanyLogoUrl("invalid", null, name);
    if (result.url?.startsWith("data:image/svg+xml;base64,")) {
      const base64 = result.url.split("base64,")[1];
      const svg = Buffer.from(base64, "base64").toString("utf8");
      const colorMatch = svg.match(/stop-color="([^"]+)"/);
      const initialsMatch = svg.match(/<text[^>]*>([^<]+)<\/text>/);
      console.log(`  ${name.padEnd(20)} → ${initialsMatch?.[1]?.padEnd(4)} | ${colorMatch?.[1]}`);
      if (colorMatch?.[1]) colors.push(colorMatch[1]);
    }
  }

  const uniqueColors = new Set(colors);
  console.log(`\n  Unique colors: ${uniqueColors.size}/${colors.length}`);

  // Test 5: No name and no domain should return null
  console.log("\nTest 5: No name and no valid domain");
  const result5 = await getCompanyLogoUrl("blocked.linkedin.com", null, null);
  console.log(`  Source: ${result5.source}`);
  console.log(`  URL: ${result5.url}`);

  console.log("\n✅ Generated logo tests complete!");
}

testGeneratedLogos().catch(console.error);
