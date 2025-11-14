// Comprehensive test to verify the complete logo fallback flow
// Run with: npx tsx scripts/test-logo-fallback-flow.ts

import { getCompanyLogoUrl, shouldUpdateLogo, getLogoSource } from "@/lib/media/logo";

async function testLogoFallbackFlow() {
  console.log("🧪 Testing Complete Logo Fallback Flow\n");

  // Scenario 1: Company with no logo_url, has name but no valid domain
  console.log("Scenario 1: No logo_url, name='Ashby', domain=null");
  const s1 = await getCompanyLogoUrl("invalid", null, "Ashby");
  console.log(`  Result: source=${s1.source}, url=${s1.url?.substring(0, 50)}...`);
  console.log(`  Should update from null: ${shouldUpdateLogo(null, s1.url)}`);
  console.log(`  Logo source: ${getLogoSource(s1.url)}\n`);

  // Scenario 2: Company with generated logo, now we find a real logo
  console.log("Scenario 2: Current=generated, New=google");
  const currentGenerated = s1.url;
  const newGoogle = "https://www.google.com/s2/favicons?domain=ashbyhq.com&sz=128";
  console.log(`  Current source: ${getLogoSource(currentGenerated)}`);
  console.log(`  New source: ${getLogoSource(newGoogle)}`);
  console.log(`  Should update (upgrade): ${shouldUpdateLogo(currentGenerated, newGoogle)}\n`);

  // Scenario 3: Company with google logo, should NOT downgrade to generated
  console.log("Scenario 3: Current=google, New=generated");
  const currentGoogle = "https://www.google.com/s2/favicons?domain=example.com&sz=128";
  console.log(`  Current source: ${getLogoSource(currentGoogle)}`);
  console.log(`  New source: ${getLogoSource(currentGenerated)}`);
  console.log(`  Should update (downgrade): ${shouldUpdateLogo(currentGoogle, currentGenerated)}\n`);

  // Scenario 4: Multi-word name generates proper initials
  console.log("Scenario 4: Multi-word company name");
  const s4 = await getCompanyLogoUrl("invalid", null, "Upward Pathway Consulting");
  if (s4.url?.startsWith("data:image/svg+xml;base64,")) {
    const base64 = s4.url.split("base64,")[1];
    const svg = Buffer.from(base64, "base64").toString("utf8");
    const initialsMatch = svg.match(/<text[^>]*>([^<]+)<\/text>/);
    console.log(`  Company: "Upward Pathway Consulting"`);
    console.log(`  Generated initials: ${initialsMatch?.[1]}`);
    console.log(`  Expected: "UP" (first letter of first two words)\n`);
  }

  // Scenario 5: Single-word name generates proper initials
  console.log("Scenario 5: Single-word company name");
  const s5 = await getCompanyLogoUrl("invalid", null, "Proxify");
  if (s5.url?.startsWith("data:image/svg+xml;base64,")) {
    const base64 = s5.url.split("base64,")[1];
    const svg = Buffer.from(base64, "base64").toString("utf8");
    const initialsMatch = svg.match(/<text[^>]*>([^<]+)<\/text>/);
    console.log(`  Company: "Proxify"`);
    console.log(`  Generated initials: ${initialsMatch?.[1]}`);
    console.log(`  Expected: "PR" (first 2 letters)\n`);
  }

  // Scenario 6: Provider hierarchy test
  console.log("Scenario 6: Provider hierarchy (rank-based)");
  const sources = [
    { url: "data:image/svg+xml;base64,abc", name: "generated" },
    { url: "https://www.google.com/s2/favicons?domain=ex.com&sz=128", name: "google" },
    { url: "https://icons.duckduckgo.com/ip3/ex.com.ico", name: "duckduckgo" },
    { url: "https://logo.dev/ex.com", name: "logo.dev" },
  ];

  console.log("  Provider hierarchy (rank):");
  for (const source of sources) {
    const detectedSource = getLogoSource(source.url);
    console.log(`    ${source.name.padEnd(12)} → detected as: ${detectedSource}`);
  }

  console.log("\n  Upgrade matrix:");
  for (let i = 0; i < sources.length; i++) {
    for (let j = 0; j < sources.length; j++) {
      if (i !== j) {
        const from = sources[i].name;
        const to = sources[j].name;
        const allowed = shouldUpdateLogo(sources[i].url, sources[j].url);
        const symbol = allowed ? "✅" : "❌";
        console.log(`    ${symbol} ${from.padEnd(12)} → ${to.padEnd(12)}: ${allowed ? "allowed" : "forbidden"}`);
      }
    }
  }

  // Scenario 7: Name with special characters
  console.log("\nScenario 7: Company name with special characters");
  const s7 = await getCompanyLogoUrl("invalid", null, "People & Co.");
  if (s7.url?.startsWith("data:image/svg+xml;base64,")) {
    const base64 = s7.url.split("base64,")[1];
    const svg = Buffer.from(base64, "base64").toString("utf8");
    const initialsMatch = svg.match(/<text[^>]*>([^<]+)<\/text>/);
    console.log(`  Company: "People & Co."`);
    console.log(`  Generated initials: ${initialsMatch?.[1]}`);
    console.log(`  (Special characters stripped)\n`);
  }

  console.log("✅ All flow tests complete!");
}

testLogoFallbackFlow().catch(console.error);
