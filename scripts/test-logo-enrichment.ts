// scripts/test-logo-enrichment.ts
// Quick test script to validate logo enrichment functionality

import * as dotenv from "dotenv";
dotenv.config({ path: ".env.local" });

import { getCompanyLogoUrl, normalizeDomain, shouldUpdateLogo, isLogoDevUrl } from "@/lib/media/logo";

async function testLogoEnrichment() {
  console.log("🧪 Testing Logo Enrichment Utility\n");
  console.log("=" .repeat(60));

  // Test 1: Domain normalization
  console.log("\n1️⃣  Testing domain normalization:");
  const testDomains = [
    "https://www.example.com/path?query=1",
    "www.example.com",
    "example.com",
    "EXAMPLE.COM",
    "   example.com   ",
    "invalid domain with spaces",
    "",
    null,
  ];

  testDomains.forEach((domain) => {
    const normalized = normalizeDomain(domain);
    console.log(`   ${String(domain).padEnd(40)} → ${normalized}`);
  });

  // Test 2: Logo.dev URL detection
  console.log("\n2️⃣  Testing logo.dev URL detection:");
  const testUrls = [
    "https://logo.dev/domains/example.com",
    "https://other-cdn.com/logo.png",
    "",
    null,
  ];

  testUrls.forEach((url) => {
    const isLogoDev = isLogoDevUrl(url);
    console.log(`   ${String(url).padEnd(45)} → ${isLogoDev}`);
  });

  // Test 3: Should update logo logic
  console.log("\n3️⃣  Testing should update logo logic:");
  const updateTests = [
    { current: null, new: "https://logo.dev/domains/example.com", expected: true },
    { current: "", new: "https://logo.dev/domains/example.com", expected: true },
    { current: "https://other-cdn.com/logo.png", new: "https://logo.dev/domains/example.com", expected: true },
    { current: "https://logo.dev/domains/example.com", new: "https://logo.dev/domains/example.com", expected: false },
    { current: "https://logo.dev/domains/example.com", new: null, expected: false },
  ];

  updateTests.forEach(({ current, new: newUrl, expected }, idx) => {
    const shouldUpdate = shouldUpdateLogo(current, newUrl);
    const status = shouldUpdate === expected ? "✅" : "❌";
    console.log(`   ${status} Test ${idx + 1}: current="${current}" new="${newUrl}" → ${shouldUpdate} (expected: ${expected})`);
  });

  // Test 4: Fetch real logos (if we want to test network calls)
  console.log("\n4️⃣  Testing real logo fetching (this may take a few seconds):");
  const testCompanies = [
    "stripe.com",
    "github.com",
    "invalid-domain-that-definitely-does-not-exist-123456.com",
  ];

  for (const domain of testCompanies) {
    try {
      console.log(`\n   Testing: ${domain}`);
      const result = await getCompanyLogoUrl(domain);
      console.log(`   → Result: ${result.source === 'logo.dev' ? '✅' : '⚠️ '} ${result.source}`);
      if (result.url) {
        console.log(`   → URL: ${result.url}`);
      } else {
        console.log(`   → No logo found`);
      }
    } catch (error) {
      console.error(`   ❌ Error:`, error instanceof Error ? error.message : error);
    }
  }

  console.log("\n" + "=".repeat(60));
  console.log("✅ Logo enrichment utility tests complete!\n");
}

// Run tests
testLogoEnrichment().catch((error) => {
  console.error("❌ Test failed:", error);
  process.exit(1);
});
