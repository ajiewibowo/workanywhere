// Test to simulate retry-company-logos behavior for companies with no domain
// Run with: npx tsx scripts/test-retry-no-domain.ts

import { getCompanyLogoUrl, shouldUpdateLogo, getLogoSource } from "@/lib/media/logo";

async function testRetryNoDomain() {
  console.log("🧪 Testing retry-company-logos behavior for companies with no domain\n");

  // Simulate companies with NULL domain (like Ashby, Proxify AB, etc.)
  const companies = [
    { id: "1", name: "Ashby", domain: null, logo_url: null },
    { id: "2", name: "Proxify AB", domain: null, logo_url: null },
    { id: "3", name: "inBeat Agency", domain: null, logo_url: null },
    { id: "4", name: "Upward Pathway", domain: null, logo_url: null },
    { id: "5", name: "Hook", domain: null, logo_url: null },
    { id: "6", name: "The Flex", domain: null, logo_url: null },
  ];

  let processed = 0;
  let updated = 0;
  let failed = 0;

  console.log("Processing companies...\n");

  for (const company of companies) {
    processed++;

    // Simulate the new behavior: pass empty string if domain is null
    const domain = company.domain || '';

    console.log(`--- ${company.name} ---`);
    console.log(`  Domain: ${company.domain || '(null)'}`);

    const logoResult = await getCompanyLogoUrl(
      domain,
      company.logo_url,
      company.name
    );

    const currentLogo = company.logo_url;
    const newLogo = logoResult?.url && logoResult.source !== 'none' ? logoResult.url : null;

    if (!newLogo) {
      failed++;
      console.log(`  ❌ FAILED: No logo generated`);
      continue;
    }

    // Check if we should update
    let shouldWrite = false;
    if (!currentLogo) {
      shouldWrite = true;
    } else {
      shouldWrite = shouldUpdateLogo(currentLogo, newLogo);
    }

    if (shouldWrite) {
      updated++;
      console.log(`  ✅ UPDATED: source=${logoResult.source}`);
      console.log(`     URL: ${newLogo.substring(0, 60)}...`);

      // Verify it's a valid SVG data URL
      if (newLogo.startsWith('data:image/svg+xml;base64,')) {
        const base64 = newLogo.split('base64,')[1];
        const svg = Buffer.from(base64, 'base64').toString('utf8');
        const initialsMatch = svg.match(/<text[^>]*>([^<]+)<\/text>/);
        console.log(`     Initials: ${initialsMatch?.[1]}`);
      }
    } else {
      console.log(`  ⏭️  SKIPPED: shouldWrite=false`);
    }

    console.log();
  }

  console.log("=== SUMMARY ===");
  console.log(`processed: ${processed}`);
  console.log(`updated: ${updated}`);
  console.log(`failed: ${failed}`);
  console.log();

  if (updated === companies.length && failed === 0) {
    console.log("✅ SUCCESS: All companies got generated SVG logos!");
  } else {
    console.log("❌ ISSUE: Some companies did not get logos");
  }
}

testRetryNoDomain().catch(console.error);
