/**
 * ⚠️ ROLE LAYOUT STABILITY TEST ⚠️
 *
 * This test ensures the RoleTemplate layout never changes unintentionally.
 * It checks for the presence of key sections that MUST exist in the role page.
 *
 * Run: tsx scripts/test-role-layout-stability.ts
 */

import fetch from "node-fetch";

const BASE_URL = process.env.QA_BASE_URL || "http://localhost:3000";

// Test a canonical role page
const TEST_ROLE_SLUG = "software-engineer";

/**
 * Key sections that MUST exist in the role page layout
 * These correspond to blocks in RoleTemplate
 */
const REQUIRED_SECTIONS = [
  {
    name: "Role Overview",
    // RoleOverviewBlock renders overview content
    // Check for common overview text patterns or heading
    patterns: ["overview", "role", "remote"],
    description: "Role Overview & Industry Context section",
  },
  {
    name: "Market Signals",
    // Market Signals are in SeoSection -> SignalsBlock
    patterns: ["Market Signals", "market signals", "signals"],
    description: "Market Signals section in SEO content",
  },
  {
    name: "Frequently Asked Questions",
    // FAQ is in SeoSection -> FAQBlock
    patterns: ["FAQ", "Frequently Asked", "Questions", "faq"],
    description: "Frequently Asked Questions section",
  },
  {
    name: "Quick Facts",
    // RoleQuickFactsBlock
    patterns: ["Quick Facts", "quick facts"],
    description: "Quick Facts sidebar block",
  },
  {
    name: "Live Jobs",
    // LiveJobsBlock
    patterns: ["Jobs", "Open Positions", "Remote Jobs"],
    description: "Live Jobs listing section",
  },
] as const;

interface TestResult {
  section: string;
  found: boolean;
  description: string;
}

async function testRoleLayoutStability(slug: string): Promise<{
  passed: boolean;
  results: TestResult[];
  errors: string[];
}> {
  const url = `${BASE_URL}/remote-jobs/${slug}`;
  console.log(`\n🔍 Testing role page layout stability → ${url}`);

  const results: TestResult[] = [];
  const errors: string[] = [];

  try {
    const res = await fetch(url, {
      headers: { "User-Agent": "WA-PRO-Layout-Stability-Test/1.0" },
    });

    if (!res.ok) {
      errors.push(`HTTP ${res.status} for ${slug}`);
      return { passed: false, results, errors };
    }

    const html = await res.text();

    // Check for each required section
    for (const section of REQUIRED_SECTIONS) {
      const found = section.patterns.some((pattern) =>
        html.toLowerCase().includes(pattern.toLowerCase())
      );

      results.push({
        section: section.name,
        found,
        description: section.description,
      });

      if (!found) {
        errors.push(
          `❌ Missing: ${section.name} (${section.description})`
        );
      }
    }

    // Check for hydration errors (indicates layout issues)
    if (html.includes("hydration") || html.includes("Hydration failed")) {
      errors.push("❌ Hydration error detected - layout may be broken");
    }

    const passed = errors.length === 0;

    if (passed) {
      console.log(`✅ All required sections found for: ${slug}`);
    } else {
      console.error(`❌ Layout stability check FAILED for: ${slug}`);
      errors.forEach((err) => console.error(`   ${err}`));
    }

    return { passed, results, errors };
  } catch (err) {
    const errorMsg = `[ERROR] ${slug}: ${err instanceof Error ? err.message : String(err)}`;
    errors.push(errorMsg);
    console.error(errorMsg);
    return { passed: false, results, errors };
  }
}

async function run() {
  console.log("🚀 Role Layout Stability Test");
  console.log("=" .repeat(50));
  console.log(`Testing: /remote-jobs/${TEST_ROLE_SLUG}`);
  console.log(`Base URL: ${BASE_URL}`);
  console.log("=" .repeat(50));

  const { passed, results, errors } = await testRoleLayoutStability(
    TEST_ROLE_SLUG
  );

  console.log("\n📊 Test Results:");
  console.log("-".repeat(50));
  results.forEach((result) => {
    const icon = result.found ? "✅" : "❌";
    console.log(`${icon} ${result.section}: ${result.description}`);
  });

  console.log("\n" + "=".repeat(50));
  if (passed) {
    console.log("✅ LAYOUT STABILITY CHECK PASSED");
    console.log("   All required sections are present.");
    process.exit(0);
  } else {
    console.log("❌ LAYOUT STABILITY CHECK FAILED");
    console.log("   Some required sections are missing or broken.");
    console.log("\nErrors:");
    errors.forEach((err) => console.log(`   ${err}`));
    process.exit(1);
  }
}

// Run if executed directly
if (require.main === module) {
  run().catch((err) => {
    console.error("Fatal error:", err);
    process.exit(1);
  });
}

export { testRoleLayoutStability, REQUIRED_SECTIONS };

