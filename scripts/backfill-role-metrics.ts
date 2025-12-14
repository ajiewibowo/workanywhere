// scripts/backfill-role-metrics.ts
//
// BACKFILL ROLE_METRICS v2.1 (ROLE CATEGORY FILTERING)
// MODE: SAFE FAST EXECUTION — AJIE PRESET
//
// 🎯 OBJECTIVE: Fix KUALITAS ROLE_METRICS hasil backfill v1 + v2.1 category filtering
// 📌 Fokus: DATA QUALITY ONLY - NO UI, NO SEO, NO TEMPLATE CHANGES
//
// v2 FIXES:
// ✅ FIX 1 — HARD DEFAULT REMOTE STATUS: Always "Fully Remote"
// ✅ FIX 2 — STRICTER QUICK FACTS GATING: (activeRoles >= 5 OR jobsLast30d >= 3) AND dominantTech >= 3
// ✅ FIX 3 — FILTER SOFT SKILLS: Exclude soft skills from dominantTech
// ✅ FIX 4 — LOW CONFIDENCE HANDLING: activeRoles <= 2 AND jobsLast30d === 0 → NOT READY
//
// v2.1 FIXES:
// ✅ FIX 5 — ROLE CATEGORY FILTERING: Quick Facts only for engineering/data/product roles

// Load environment variables from .env.local
import { config } from "dotenv";
import { resolve } from "path";

config({ path: resolve(process.cwd(), ".env.local") });

import { getEnabledCanonicalRoles } from "@/lib/programmatic/data/canonical-roles";
import { createServerClient } from "@/lib/supabase/server";
import { getCanonicalRoleJobAliases } from "@/lib/programmatic/data/canonical-role-job-aliases";
import { keywordClusters } from "@/lib/programmatic/keyword-clusters";
import { subDays } from "date-fns";
import { ProgrammaticRoleSlug } from "@/lib/programmatic/types";

type RoleMetricsMinimal = {
  slug: string;
  remoteStatus?: "Fully Remote" | "Hybrid" | "Onsite";
  seniority?: "Entry" | "Mid" | "Senior";
  activeRoles?: number;
  jobsLast30d?: number;
  dominantTech?: string[];
};

/**
 * FIX 3: Soft/generic skills to exclude from dominantTech
 * These are not tech stacks - they are soft skills / generic capabilities
 */
const SOFT_SKILLS_BLACKLIST = [
  "communication",
  "collaboration",
  "project management",
  "problem solving",
  "leadership",
  "teamwork",
  "stakeholder",
  "presentation",
  "organization",
  "management",
];

/**
 * FIX 5: Determine role category based on slug
 * RULE-BASED ONLY - NO GPT, NO INFERENCE
 *
 * Categories:
 * - "engineering": Software engineers, developers, DevOps, SRE, etc.
 * - "data": Data analysts, data scientists, ML engineers, BI analysts, etc.
 * - "product": Product managers, product designers, etc.
 * - "other": All other roles (VA, copywriter, sales, marketing, etc.)
 */
function getRoleCategory(slug: string): "engineering" | "data" | "product" | "other" {
  const lower = slug.toLowerCase();

  // Engineering roles: engineer, developer, devops, sre, architect, etc.
  if (
    lower.includes("engineer") ||
    lower.includes("developer") ||
    lower.includes("devops") ||
    lower.includes("sre") ||
    lower.includes("architect") ||
    lower.includes("programmer")
  ) {
    return "engineering";
  }

  // Data roles: data, analytics, ml, ai, bi, etc.
  if (
    lower.includes("data") ||
    lower.includes("analytics") ||
    lower.includes("analyst") ||
    lower.includes("ml") ||
    lower.includes("machine-learning") ||
    lower.includes("ai") ||
    lower.includes("scientist") ||
    lower.includes("bi-")
  ) {
    return "data";
  }

  // Product roles: product manager, product designer, etc.
  if (lower.includes("product")) {
    return "product";
  }

  // Everything else (VA, copywriter, sales, marketing, etc.)
  return "other";
}

/**
 * Calculate metrics for a single role based on job data
 * RULE-BASED ONLY - NO GPT
 */
async function calculateMetricsForRole(slug: string): Promise<RoleMetricsMinimal> {
  const supabase = createServerClient();

  // Get keywords for this role
  let keywords = keywordClusters[slug as ProgrammaticRoleSlug] || [];
  if (keywords.length === 0) {
    keywords = getCanonicalRoleJobAliases(slug);
  }
  if (keywords.length === 0) {
    // Fallback: humanized slug
    keywords = [
      slug.replace(/-/g, " "),
      slug.replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()),
    ];
  }

  // Build OR query for keyword matching
  const keywordConditions = keywords.map((k) => `title.ilike.%${k}%`).join(",");

  // Fetch jobs matching keywords
  const { data: jobs, error } = await supabase
    .from("jobs")
    .select(
      `
      id,
      title,
      skills,
      posted_at,
      source_posted_at,
      remote_type
    `
    )
    .not("company_id", "is", null)
    .or("is_duplicate_of_ats.is.null,is_duplicate_of_ats.eq.false")
    .or("is_closed.is.null,is_closed.eq.false")
    .or(keywordConditions)
    .limit(200);

  if (error || !jobs) {
    console.error(`[ERROR] ${slug}: Failed to fetch jobs`, error);
    return { slug };
  }

  const metrics: RoleMetricsMinimal = { slug };

  // 1. activeRoles - total jobs
  metrics.activeRoles = jobs.length;

  // 2. jobsLast30d - jobs posted in last 30 days
  const thirtyDaysAgo = subDays(new Date(), 30).toISOString();
  metrics.jobsLast30d = jobs.filter((job) => {
    const postedAt = job.posted_at || job.source_posted_at;
    if (!postedAt) return false;
    return new Date(postedAt) >= new Date(thirtyDaysAgo);
  }).length;

  // 3. dominantTech - top 3-5 tech from job skills
  // FIX 3: Filter out soft/generic skills before aggregating
  const techCountMap = new Map<string, number>();
  for (const job of jobs) {
    if (!job.skills || !Array.isArray(job.skills)) continue;
    for (const skill of job.skills) {
      if (typeof skill === "string" && skill.trim()) {
        const normalized = skill.trim();

        // FIX 3: Skip soft skills (case-insensitive check)
        const isBlacklisted = SOFT_SKILLS_BLACKLIST.some((blacklisted) =>
          normalized.toLowerCase().includes(blacklisted.toLowerCase())
        );
        if (isBlacklisted) continue;

        techCountMap.set(normalized, (techCountMap.get(normalized) || 0) + 1);
      }
    }
  }

  const topTech = Array.from(techCountMap.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([tech]) => tech);

  if (topTech.length >= 3) {
    metrics.dominantTech = topTech;
  }

  // 4. remoteStatus - HARD DEFAULT TO "Fully Remote"
  // FIX 1: WA.pro is a REMOTE JOBS PLATFORM - always default to "Fully Remote"
  // Do NOT infer from job data - this caused almost all roles to show "Onsite" in v1
  metrics.remoteStatus = "Fully Remote";

  // 5. seniority - based on title keywords
  const titleText = jobs.map((j) => j.title?.toLowerCase() || "").join(" ");
  const seniorCount = (titleText.match(/senior|lead|principal|staff/g) || []).length;
  const juniorCount = (titleText.match(/junior|entry|associate|intern/g) || []).length;
  const midCount = (titleText.match(/mid|intermediate/g) || []).length;

  if (seniorCount > juniorCount && seniorCount > midCount) {
    metrics.seniority = "Senior";
  } else if (juniorCount > seniorCount && juniorCount > midCount) {
    metrics.seniority = "Entry";
  } else {
    metrics.seniority = "Mid";
  }

  return metrics;
}

/**
 * Count valid fields in metrics (for reporting)
 */
function countValidFields(metrics: RoleMetricsMinimal): number {
  let count = 0;
  if (metrics.remoteStatus) count++;
  if (metrics.seniority) count++;
  if (metrics.activeRoles !== undefined) count++;
  if (metrics.jobsLast30d !== undefined) count++;
  if (metrics.dominantTech && metrics.dominantTech.length >= 3) count++;
  return count;
}

/**
 * FIX 2 + FIX 4 + FIX 5: Check if role is ready for Quick Facts
 * STRICTER RULES:
 * - Must be in relevant category (engineering, data, or product)
 * - Must have (activeRoles >= 5 OR jobsLast30d >= 3)
 * - Must have dominantTech.length >= 3
 * - Must NOT be low confidence (activeRoles <= 2 AND jobsLast30d === 0)
 */
function isReadyForQuickFacts(metrics: RoleMetricsMinimal): boolean {
  // FIX 5: Category filtering - Quick Facts only for engineering/data/product
  const category = getRoleCategory(metrics.slug);
  if (!["engineering", "data", "product"].includes(category)) {
    return false;
  }

  // FIX 4: Low confidence roles - NOT READY
  if (
    (metrics.activeRoles ?? 0) <= 2 &&
    (metrics.jobsLast30d ?? 0) === 0
  ) {
    return false;
  }

  // FIX 2: Stricter gating
  const hasEnoughActivity =
    (metrics.activeRoles ?? 0) >= 5 || (metrics.jobsLast30d ?? 0) >= 3;
  const hasEnoughTech = (metrics.dominantTech?.length ?? 0) >= 3;

  return hasEnoughActivity && hasEnoughTech;
}

/**
 * Main backfill function
 */
async function backfillRoleMetrics() {
  console.log("[ROLE_METRICS_BACKFILL] Starting...\n");

  // Get all enabled canonical roles
  const canonicalRoles = getEnabledCanonicalRoles();
  console.log(`[INFO] Found ${canonicalRoles.length} enabled canonical roles\n`);

  // Deduplicate by slug (in case a role appears in both CANONICAL_ROLES and STAGED_CANONICAL_ROLES)
  const uniqueRoles = Array.from(
    new Map(canonicalRoles.map((role) => [role.slug, role])).values()
  );
  console.log(`[INFO] After deduplication: ${uniqueRoles.length} unique roles\n`);

  const allMetrics: RoleMetricsMinimal[] = [];
  const summary: {
    slug: string;
    fieldsFilled: string[];
    fieldsMissing: string[];
    validCount: number;
  }[] = [];

  // Process each role
  for (const role of uniqueRoles) {
    console.log(`[PROCESSING] ${role.slug}...`);

    const metrics = await calculateMetricsForRole(role.slug);
    allMetrics.push(metrics);

    // Build summary
    const fieldsFilled: string[] = [];
    const fieldsMissing: string[] = [];

    if (metrics.remoteStatus) {
      fieldsFilled.push(`remoteStatus: "${metrics.remoteStatus}"`);
    } else {
      fieldsMissing.push("remoteStatus");
    }

    if (metrics.seniority) {
      fieldsFilled.push(`seniority: "${metrics.seniority}"`);
    } else {
      fieldsMissing.push("seniority");
    }

    if (metrics.activeRoles !== undefined) {
      fieldsFilled.push(`activeRoles: ${metrics.activeRoles}`);
    } else {
      fieldsMissing.push("activeRoles");
    }

    if (metrics.jobsLast30d !== undefined) {
      fieldsFilled.push(`jobsLast30d: ${metrics.jobsLast30d}`);
    } else {
      fieldsMissing.push("jobsLast30d");
    }

    if (metrics.dominantTech && metrics.dominantTech.length >= 3) {
      fieldsFilled.push(`dominantTech: [${metrics.dominantTech.slice(0, 3).join(", ")}]`);
    } else {
      fieldsMissing.push("dominantTech");
    }

    const validCount = countValidFields(metrics);

    summary.push({
      slug: role.slug,
      fieldsFilled,
      fieldsMissing,
      validCount,
    });

    console.log(`  ✓ ${validCount}/5 fields filled`);
  }

  // Print summary
  console.log("\n" + "=".repeat(80));
  console.log("[ROLE_METRICS_BACKFILL_V2_1] SUMMARY");
  console.log("=".repeat(80) + "\n");

  // FIX 2 + FIX 4 + FIX 5: Use stricter gating logic with category filtering
  const rolesWithQuickFacts = allMetrics.filter((m) => isReadyForQuickFacts(m));
  const rolesHidden = allMetrics.filter((m) => !isReadyForQuickFacts(m));

  // Category breakdown
  const engineeringReady = rolesWithQuickFacts.filter((m) => getRoleCategory(m.slug) === "engineering");
  const dataReady = rolesWithQuickFacts.filter((m) => getRoleCategory(m.slug) === "data");
  const productReady = rolesWithQuickFacts.filter((m) => getRoleCategory(m.slug) === "product");

  const excludedNonTech = allMetrics.filter((m) => {
    const category = getRoleCategory(m.slug);
    return category === "other";
  });

  console.log(`✅ roles_ready_for_quick_facts: ${rolesWithQuickFacts.length}`);
  console.log(`   - engineering_ready: ${engineeringReady.length}`);
  console.log(`   - data_ready: ${dataReady.length}`);
  console.log(`   - product_ready: ${productReady.length}`);
  console.log(`❌ roles_hidden: ${rolesHidden.length}`);
  console.log(`   - excluded_non_tech: ${excludedNonTech.length}`);
  console.log(`📌 remoteStatus: all "Fully Remote"\n`);

  // Print roles with Quick Facts enabled
  if (rolesWithQuickFacts.length > 0) {
    console.log("ROLES WITH QUICK FACTS ENABLED:");
    rolesWithQuickFacts.forEach((m) => {
      console.log(
        `  - ${m.slug}: activeRoles=${m.activeRoles}, jobsLast30d=${m.jobsLast30d}, dominantTech=${m.dominantTech?.length ?? 0}`
      );
    });
    console.log("");
  }

  // Print roles without Quick Facts
  if (rolesHidden.length > 0) {
    console.log("ROLES HIDDEN (NOT ready for Quick Facts):");
    rolesHidden.forEach((m) => {
      const category = getRoleCategory(m.slug);
      const reason =
        category === "other"
          ? "NON_TECH_ROLE"
          : (m.activeRoles ?? 0) <= 2 && (m.jobsLast30d ?? 0) === 0
          ? "LOW CONFIDENCE"
          : (m.dominantTech?.length ?? 0) < 3
          ? "INSUFFICIENT TECH"
          : "INSUFFICIENT ACTIVITY";
      console.log(
        `  - ${m.slug} [${category}]: activeRoles=${m.activeRoles}, jobsLast30d=${m.jobsLast30d}, dominantTech=${m.dominantTech?.length ?? 0} [${reason}]`
      );
    });
    console.log("");
  }

  // Generate TypeScript registry file content
  const registryContent = generateRegistryFile(allMetrics);

  console.log("=".repeat(80));
  console.log("[OUTPUT] Generated registry file content:");
  console.log("=".repeat(80));
  console.log(registryContent);
  console.log("=".repeat(80));

  // Write to file
  const fs = await import("fs/promises");
  const path = await import("path");
  const outputPath = path.join(
    process.cwd(),
    "lib",
    "programmatic",
    "data",
    "role-metrics-registry.ts"
  );

  await fs.writeFile(outputPath, registryContent, "utf-8");
  console.log(`\n✅ Registry written to: ${outputPath}`);

  console.log("\n[ROLE_METRICS_BACKFILL] Complete!");
}

/**
 * Generate TypeScript registry file content
 */
function generateRegistryFile(allMetrics: RoleMetricsMinimal[]): string {
  const lines: string[] = [];

  lines.push("// lib/programmatic/data/role-metrics-registry.ts");
  lines.push("//");
  lines.push("// AUTO-GENERATED by scripts/backfill-role-metrics.ts");
  lines.push("// DO NOT EDIT MANUALLY");
  lines.push("//");
  lines.push("// This file contains MINIMAL ROLE_METRICS for canonical roles");
  lines.push("// to enable Quick Facts rendering (requires ≥3 valid fields).");
  lines.push("//");
  lines.push("// Fields:");
  lines.push("//   - remoteStatus: 'Fully Remote' | 'Hybrid' | 'Onsite'");
  lines.push("//   - seniority: 'Entry' | 'Mid' | 'Senior'");
  lines.push("//   - activeRoles: number (total open jobs)");
  lines.push("//   - jobsLast30d: number (jobs posted in last 30 days)");
  lines.push("//   - dominantTech: string[] (top 3-5 tech from job skills)");
  lines.push("//");
  lines.push("");

  lines.push("export type RoleMetricsMinimal = {");
  lines.push("  slug: string;");
  lines.push('  remoteStatus?: "Fully Remote" | "Hybrid" | "Onsite";');
  lines.push('  seniority?: "Entry" | "Mid" | "Senior";');
  lines.push("  activeRoles?: number;");
  lines.push("  jobsLast30d?: number;");
  lines.push("  dominantTech?: string[];");
  lines.push("};");
  lines.push("");

  lines.push("export const ROLE_METRICS_REGISTRY: Record<string, RoleMetricsMinimal> = {");

  for (const metrics of allMetrics) {
    lines.push(`  "${metrics.slug}": {`);
    lines.push(`    slug: "${metrics.slug}",`);

    if (metrics.remoteStatus) {
      lines.push(`    remoteStatus: "${metrics.remoteStatus}",`);
    }

    if (metrics.seniority) {
      lines.push(`    seniority: "${metrics.seniority}",`);
    }

    if (metrics.activeRoles !== undefined) {
      lines.push(`    activeRoles: ${metrics.activeRoles},`);
    }

    if (metrics.jobsLast30d !== undefined) {
      lines.push(`    jobsLast30d: ${metrics.jobsLast30d},`);
    }

    if (metrics.dominantTech && metrics.dominantTech.length > 0) {
      const techList = metrics.dominantTech.map((t) => `"${t}"`).join(", ");
      lines.push(`    dominantTech: [${techList}],`);
    }

    lines.push("  },");
  }

  lines.push("};");
  lines.push("");

  lines.push("/**");
  lines.push(" * Get metrics for a role slug");
  lines.push(" */");
  lines.push(
    "export function getRoleMetricsFromRegistry(slug: string): RoleMetricsMinimal | null {"
  );
  lines.push("  return ROLE_METRICS_REGISTRY[slug] ?? null;");
  lines.push("}");
  lines.push("");

  lines.push("/**");
  lines.push(" * Determine role category based on slug (for Quick Facts eligibility)");
  lines.push(" * RULE-BASED ONLY - NO GPT, NO INFERENCE");
  lines.push(" */");
  lines.push("function getRoleCategory(slug: string): \"engineering\" | \"data\" | \"product\" | \"other\" {");
  lines.push("  const lower = slug.toLowerCase();");
  lines.push("");
  lines.push("  // Engineering roles");
  lines.push("  if (");
  lines.push("    lower.includes(\"engineer\") ||");
  lines.push("    lower.includes(\"developer\") ||");
  lines.push("    lower.includes(\"devops\") ||");
  lines.push("    lower.includes(\"sre\") ||");
  lines.push("    lower.includes(\"architect\") ||");
  lines.push("    lower.includes(\"programmer\")");
  lines.push("  ) {");
  lines.push("    return \"engineering\";");
  lines.push("  }");
  lines.push("");
  lines.push("  // Data roles");
  lines.push("  if (");
  lines.push("    lower.includes(\"data\") ||");
  lines.push("    lower.includes(\"analytics\") ||");
  lines.push("    lower.includes(\"analyst\") ||");
  lines.push("    lower.includes(\"ml\") ||");
  lines.push("    lower.includes(\"machine-learning\") ||");
  lines.push("    lower.includes(\"ai\") ||");
  lines.push("    lower.includes(\"scientist\") ||");
  lines.push("    lower.includes(\"bi-\")");
  lines.push("  ) {");
  lines.push("    return \"data\";");
  lines.push("  }");
  lines.push("");
  lines.push("  // Product roles");
  lines.push("  if (lower.includes(\"product\")) {");
  lines.push("    return \"product\";");
  lines.push("  }");
  lines.push("");
  lines.push("  return \"other\";");
  lines.push("}");
  lines.push("");
  lines.push("/**");
  lines.push(" * Check if role has enough metrics for Quick Facts");
  lines.push(" * ");
  lines.push(" * v2.1 STRICTER RULES:");
  lines.push(" * - Must be in relevant category (engineering, data, or product)");
  lines.push(" * - Must have (activeRoles >= 5 OR jobsLast30d >= 3)");
  lines.push(" * - Must have dominantTech.length >= 3");
  lines.push(" * - Must NOT be low confidence (activeRoles <= 2 AND jobsLast30d === 0)");
  lines.push(" */");
  lines.push("export function hasQuickFactsMetrics(slug: string): boolean {");
  lines.push("  const metrics = getRoleMetricsFromRegistry(slug);");
  lines.push("  if (!metrics) return false;");
  lines.push("");
  lines.push("  // FIX 5: Category filtering - Quick Facts only for engineering/data/product");
  lines.push("  const category = getRoleCategory(slug);");
  lines.push("  if (![\"engineering\", \"data\", \"product\"].includes(category)) {");
  lines.push("    return false;");
  lines.push("  }");
  lines.push("");
  lines.push("  // FIX 4: Low confidence roles - NOT READY");
  lines.push("  if (");
  lines.push("    (metrics.activeRoles ?? 0) <= 2 &&");
  lines.push("    (metrics.jobsLast30d ?? 0) === 0");
  lines.push("  ) {");
  lines.push("    return false;");
  lines.push("  }");
  lines.push("");
  lines.push("  // FIX 2: Stricter gating");
  lines.push("  const hasEnoughActivity =");
  lines.push("    (metrics.activeRoles ?? 0) >= 5 || (metrics.jobsLast30d ?? 0) >= 3;");
  lines.push("  const hasEnoughTech = (metrics.dominantTech?.length ?? 0) >= 3;");
  lines.push("");
  lines.push("  return hasEnoughActivity && hasEnoughTech;");
  lines.push("}");

  return lines.join("\n");
}

// Run the backfill
backfillRoleMetrics().catch((err) => {
  console.error("[FATAL]", err);
  process.exit(1);
});
