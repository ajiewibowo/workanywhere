#!/usr/bin/env tsx
/**
 * Test role insights normalization for previously thin roles
 */

import { getRoleInsightsData } from "@/lib/roles/get-role-insights-data";

const testRoles = [
  { slug: "frontend-engineer", expectedCategory: "software-engineering" },
  { slug: "backend-engineer", expectedCategory: "software-engineering" },
  { slug: "virtual-assistant", expectedCategory: "other" },
  { slug: "seo-specialist", expectedCategory: "marketing" },
  { slug: "account-manager", expectedCategory: "sales" },
];

async function test() {
  console.log("\n" + "=".repeat(60));
  console.log("TESTING ROLE INSIGHTS NORMALIZATION");
  console.log("=".repeat(60) + "\n");

  let allPassed = true;

  for (const { slug, expectedCategory } of testRoles) {
    console.log(`\nTesting: ${slug} (category: ${expectedCategory})`);
    console.log("-".repeat(60));
    
    try {
      const result = await getRoleInsightsData(slug);
      
      if (result === null) {
        console.log(`  ❌ FAILED: Returned null (NOT_FOUND)`);
        allPassed = false;
        continue;
      }

      // Check required fields
      const checks = {
        salary: {
          hasLow: result.salary.low !== null && result.salary.low > 0,
          hasHigh: result.salary.high !== null && result.salary.high > 0,
        },
        skills: {
          count: result.keySkills?.length || 0,
          min5: (result.keySkills?.length || 0) >= 5,
        },
        relatedRoles: {
          count: result.relatedRoles?.length || 0,
          min3: (result.relatedRoles?.length || 0) >= 3,
        },
        metrics: {
          hasActiveRoles: result.metrics.activeRoles !== null && result.metrics.activeRoles !== undefined,
          hasTrendLabel: !!result.metrics.trendLabel,
          hasJobs30d: result.metrics.jobsLast30d !== null && result.metrics.jobsLast30d !== undefined,
        },
        quickFacts: {
          hasActiveRoles: result.quickFacts.activeRoles !== null && result.quickFacts.activeRoles !== undefined,
          hasSeniority: !!result.quickFacts.seniority,
          hasRemoteStatus: !!result.quickFacts.remoteStatus,
        },
      };

      console.log(`  Salary: low=${result.salary.low}, high=${result.salary.high}`);
      console.log(`    ✓ Has low: ${checks.salary.hasLow}`);
      console.log(`    ✓ Has high: ${checks.salary.hasHigh}`);

      console.log(`  Skills: ${checks.skills.count} total`);
      console.log(`    ✓ Has ≥5 skills: ${checks.skills.min5}`);
      if (checks.skills.count > 0) {
        console.log(`    Sample: ${result.keySkills.slice(0, 3).join(", ")}`);
      }

      console.log(`  Related Roles: ${checks.relatedRoles.count} total`);
      console.log(`    ✓ Has ≥3 roles: ${checks.relatedRoles.min3}`);
      if (checks.relatedRoles.count > 0) {
        console.log(`    Sample: ${result.relatedRoles.slice(0, 3).map(r => r.title).join(", ")}`);
      }

      console.log(`  Metrics:`);
      console.log(`    Active Roles: ${result.metrics.activeRoles ?? "null"}`);
      console.log(`    Trend Label: ${result.metrics.trendLabel ?? "null"}`);
      console.log(`    Jobs Last 30d: ${result.metrics.jobsLast30d ?? "null"}`);
      console.log(`    ✓ Has activeRoles: ${checks.metrics.hasActiveRoles}`);
      console.log(`    ✓ Has trendLabel: ${checks.metrics.hasTrendLabel}`);
      console.log(`    ✓ Has jobsLast30d: ${checks.metrics.hasJobs30d}`);

      console.log(`  Quick Facts:`);
      console.log(`    Active Roles: ${result.quickFacts.activeRoles ?? "null"}`);
      console.log(`    Seniority: ${result.quickFacts.seniority}`);
      console.log(`    Remote Status: ${result.quickFacts.remoteStatus}`);
      console.log(`    ✓ Has activeRoles: ${checks.quickFacts.hasActiveRoles}`);
      console.log(`    ✓ Has seniority: ${checks.quickFacts.hasSeniority}`);
      console.log(`    ✓ Has remoteStatus: ${checks.quickFacts.hasRemoteStatus}`);

      // Overall validation
      const allChecksPass = 
        checks.salary.hasLow &&
        checks.salary.hasHigh &&
        checks.skills.min5 &&
        checks.relatedRoles.min3 &&
        checks.metrics.hasActiveRoles &&
        checks.metrics.hasTrendLabel &&
        checks.metrics.hasJobs30d &&
        checks.quickFacts.hasActiveRoles &&
        checks.quickFacts.hasSeniority &&
        checks.quickFacts.hasRemoteStatus;

      if (allChecksPass) {
        console.log(`\n  ✅ PASSED: All required fields present`);
      } else {
        console.log(`\n  ❌ FAILED: Missing required fields`);
        allPassed = false;
      }

    } catch (error) {
      console.log(`  ❌ ERROR: ${error instanceof Error ? error.message : String(error)}`);
      allPassed = false;
    }
  }

  console.log("\n" + "=".repeat(60));
  if (allPassed) {
    console.log("✅ ALL TESTS PASSED");
    console.log("Normalization is working correctly for all test roles.");
  } else {
    console.log("❌ SOME TESTS FAILED");
    process.exit(1);
  }
  console.log("=".repeat(60) + "\n");
}

test().catch((error) => {
  console.error("Fatal error:", error);
  process.exit(1);
});

