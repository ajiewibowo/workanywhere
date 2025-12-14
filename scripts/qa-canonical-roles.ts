#!/usr/bin/env tsx
/**
 * QA Script: Canonical Role Pages Validation
 * 
 * Validates that enabled canonical role pages:
 * 1. Return 200 OK
 * 2. Render without errors
 * 3. Have valid metadata
 * 4. Show job count logic works
 * 
 * Usage:
 *   npm run qa:canonical-roles
 *   tsx scripts/qa-canonical-roles.ts
 *   tsx scripts/qa-canonical-roles.ts --enabled-only
 */

import { getEnabledCanonicalRoles } from "@/lib/programmatic/data/canonical-roles";

const BASE_URL = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

interface ValidationResult {
  slug: string;
  label: string;
  status: "pass" | "fail" | "warning";
  statusCode?: number;
  error?: string;
  hasJobs?: boolean;
  jobCount?: number;
}

/**
 * Validate a single canonical role page
 */
async function validateRolePage(slug: string, label: string): Promise<ValidationResult> {
  const url = `${BASE_URL}/remote-jobs/${slug}`;
  
  try {
    const response = await fetch(url, {
      method: "GET",
      headers: {
        "User-Agent": "QA-Canonical-Roles/1.0",
      },
    });

    const statusCode = response.status;
    const html = await response.text();

    // Check 1: Status code
    if (statusCode !== 200) {
      return {
        slug,
        label,
        status: "fail",
        statusCode,
        error: `Expected 200, got ${statusCode}`,
      };
    }

    // Check 2: Page renders (has basic HTML structure)
    if (!html.includes("<html") && !html.includes("<!DOCTYPE")) {
      return {
        slug,
        label,
        status: "fail",
        statusCode: 200,
        error: "Page does not contain valid HTML structure",
      };
    }

    // Check 3: Has title tag
    const titleMatch = html.match(/<title[^>]*>([^<]+)<\/title>/i);
    if (!titleMatch) {
      return {
        slug,
        label,
        status: "warning",
        statusCode: 200,
        error: "No title tag found",
      };
    }

    // Check 4: Has canonical URL
    const canonicalMatch = html.match(/<link[^>]*rel=["']canonical["'][^>]*href=["']([^"']+)["']/i);
    if (!canonicalMatch) {
      return {
        slug,
        label,
        status: "warning",
        statusCode: 200,
        error: "No canonical URL found",
      };
    }

    // Check 5: Job count logic (check for job-related content)
    const hasJobs = html.includes("job") || html.includes("position") || html.includes("opening");
    const jobCountMatch = html.match(/(\d+)\s*(?:remote\s*)?(?:job|position|opening)/i);
    const jobCount = jobCountMatch ? parseInt(jobCountMatch[1], 10) : undefined;

    // Check 6: No error messages in HTML
    const hasErrors = 
      html.includes("Error:") ||
      html.includes("error") ||
      html.includes("404") ||
      html.includes("Not Found");

    if (hasErrors && !hasJobs) {
      return {
        slug,
        label,
        status: "fail",
        statusCode: 200,
        error: "Page contains error messages",
        hasJobs: false,
      };
    }

    // Warning if no jobs found (but page renders OK)
    if (!hasJobs) {
      return {
        slug,
        label,
        status: "warning",
        statusCode: 200,
        hasJobs: false,
        error: "Page renders but no jobs found",
      };
    }

    return {
      slug,
      label,
      status: "pass",
      statusCode: 200,
      hasJobs: true,
      jobCount,
    };
  } catch (error) {
    return {
      slug,
      label,
      status: "fail",
      error: error instanceof Error ? error.message : String(error),
    };
  }
}

/**
 * Main QA function
 */
async function runQA(enabledOnly: boolean = true) {
  console.log("🔍 Canonical Role Pages QA\n");
  console.log(`Base URL: ${BASE_URL}\n`);

  const roles = enabledOnly 
    ? getEnabledCanonicalRoles()
    : getEnabledCanonicalRoles(); // For now, only check enabled

  console.log(`Checking ${roles.length} canonical role(s)...\n`);

  const results: ValidationResult[] = [];

  // Validate in batches (to avoid overwhelming the server)
  const BATCH_SIZE = 5;
  for (let i = 0; i < roles.length; i += BATCH_SIZE) {
    const batch = roles.slice(i, i + BATCH_SIZE);
    const batchResults = await Promise.all(
      batch.map((role) => validateRolePage(role.slug, role.label))
    );
    results.push(...batchResults);

    // Progress indicator
    console.log(`✓ Checked ${Math.min(i + BATCH_SIZE, roles.length)}/${roles.length} roles...`);

    // Small delay between batches
    if (i + BATCH_SIZE < roles.length) {
      await new Promise((resolve) => setTimeout(resolve, 500));
    }
  }

  // Summary
  console.log("\n" + "=".repeat(60));
  console.log("QA Results Summary");
  console.log("=".repeat(60) + "\n");

  const passed = results.filter((r) => r.status === "pass");
  const warnings = results.filter((r) => r.status === "warning");
  const failed = results.filter((r) => r.status === "fail");

  console.log(`✅ Passed: ${passed.length}`);
  console.log(`⚠️  Warnings: ${warnings.length}`);
  console.log(`❌ Failed: ${failed.length}\n`);

  // Show failures
  if (failed.length > 0) {
    console.log("❌ Failed Roles:");
    failed.forEach((r) => {
      console.log(`  - ${r.slug} (${r.label})`);
      console.log(`    Error: ${r.error || "Unknown error"}`);
      if (r.statusCode) {
        console.log(`    Status: ${r.statusCode}`);
      }
    });
    console.log();
  }

  // Show warnings
  if (warnings.length > 0) {
    console.log("⚠️  Warnings:");
    warnings.forEach((r) => {
      console.log(`  - ${r.slug} (${r.label})`);
      if (r.error) {
        console.log(`    ${r.error}`);
      }
      if (r.hasJobs === false) {
        console.log(`    No jobs found (may be expected for new roles)`);
      }
    });
    console.log();
  }

  // Exit code
  const exitCode = failed.length > 0 ? 1 : 0;
  process.exit(exitCode);
}

// CLI
const args = process.argv.slice(2);
const enabledOnly = !args.includes("--all");

runQA(enabledOnly).catch((error) => {
  console.error("QA script error:", error);
  process.exit(1);
});

