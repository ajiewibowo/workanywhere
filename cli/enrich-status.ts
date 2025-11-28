// Usage:
// 1) Ensure env: NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY
// 2) Run: pnpm tsx cli/enrich-status.ts
//
// This script provides a read-only status report of enrichment backlog in the jobs table.
// It displays:
// - Global totals: total jobs, missing summary, missing perks, missing skills, missing HTML
// - Per-source breakdown: ashby, greenhouse, remoteok, wwr, remotive, jobicy, etc.
//
// No data is modified - this is purely a reporting tool.

import * as dotenv from "dotenv";
dotenv.config({ path: ".env.local" });
import { createClient } from "@supabase/supabase-js";

interface GlobalStats {
  total_jobs: number;
  missing_summary: number;
  missing_perks: number;
  missing_skills: number;
  missing_html: number;
}

interface SourceStats {
  source: string;
  missing_summary: number;
  missing_perks: number;
  missing_skills: number;
  missing_html: number;
  total: number;
}

/**
 * Pad a string to a specific length for console alignment
 */
function padEnd(str: string, length: number): string {
  return str.padEnd(length, ' ');
}

/**
 * Pad a number to a specific length for console alignment
 */
function padNumber(num: number, length: number): string {
  return num.toString().padStart(length, ' ');
}

async function main() {
  console.log("🧠 Starting enrich-status report...\n");

  // Validate environment variables
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl || !serviceKey) {
    const missing = [];
    if (!supabaseUrl) missing.push("NEXT_PUBLIC_SUPABASE_URL");
    if (!serviceKey) missing.push("SUPABASE_SERVICE_ROLE_KEY");
    throw new Error(`Missing required environment variables: ${missing.join(", ")}`);
  }

  // Initialize Supabase client
  const supabase = createClient(supabaseUrl, serviceKey, {
    auth: { persistSession: false },
  });

  // Fetch all jobs with only the columns we need for stats
  console.log("📊 Fetching job enrichment data...");

  const { data: jobs, error } = await supabase
    .from("jobs")
    .select("source, job_summary, job_perks, skills, description_html");

  if (error) {
    console.error("[enrich-status] Failed to fetch jobs:", error);
    process.exit(1);
  }

  if (!jobs || jobs.length === 0) {
    console.log("\n✅ No jobs found in the database.");
    process.exit(0);
  }

  // Calculate global stats
  const globalStats: GlobalStats = {
    total_jobs: jobs.length,
    missing_summary: 0,
    missing_perks: 0,
    missing_skills: 0,
    missing_html: 0,
  };

  // Track per-source stats
  const sourceMap = new Map<string, {
    missing_summary: number;
    missing_perks: number;
    missing_skills: number;
    missing_html: number;
    total: number;
  }>();

  // Process each job
  for (const job of jobs) {
    const source = job.source || 'unknown';

    // Initialize source stats if needed
    if (!sourceMap.has(source)) {
      sourceMap.set(source, {
        missing_summary: 0,
        missing_perks: 0,
        missing_skills: 0,
        missing_html: 0,
        total: 0,
      });
    }

    const sourceStats = sourceMap.get(source)!;
    sourceStats.total++;

    // Check if fields are missing/empty
    const missingSummary = !job.job_summary || job.job_summary.trim() === '';
    const missingPerks = !job.job_perks || job.job_perks.trim() === '';
    const missingSkills = !job.skills || !Array.isArray(job.skills) || job.skills.length === 0;
    const missingHtml = !job.description_html || job.description_html.trim() === '';

    // Update global stats
    if (missingSummary) globalStats.missing_summary++;
    if (missingPerks) globalStats.missing_perks++;
    if (missingSkills) globalStats.missing_skills++;
    if (missingHtml) globalStats.missing_html++;

    // Update source stats
    if (missingSummary) sourceStats.missing_summary++;
    if (missingPerks) sourceStats.missing_perks++;
    if (missingSkills) sourceStats.missing_skills++;
    if (missingHtml) sourceStats.missing_html++;
  }

  // Convert source map to sorted array
  const sourceStats: SourceStats[] = Array.from(sourceMap.entries())
    .map(([source, stats]) => ({
      source,
      ...stats,
    }))
    .sort((a, b) => {
      // Sort by missing_summary desc, then by total desc
      if (b.missing_summary !== a.missing_summary) {
        return b.missing_summary - a.missing_summary;
      }
      return b.total - a.total;
    });

  // Print global stats
  console.log("\n" + "=".repeat(50));
  console.log("🧠 ENRICH STATUS – GLOBAL");
  console.log("=".repeat(50));
  console.log(`Total jobs        : ${globalStats.total_jobs.toLocaleString()}`);
  console.log(`Missing summary   : ${globalStats.missing_summary.toLocaleString()}`);
  console.log(`Missing perks     : ${globalStats.missing_perks.toLocaleString()}`);
  console.log(`Missing skills    : ${globalStats.missing_skills.toLocaleString()}`);
  console.log(`Missing HTML      : ${globalStats.missing_html.toLocaleString()}`);

  // Print per-source stats
  console.log("\n" + "=".repeat(50));
  console.log("📊 ENRICH STATUS – BY SOURCE");
  console.log("(ordered by missing summary desc)");
  console.log("=".repeat(50));

  if (sourceStats.length === 0) {
    console.log("No source data available.");
  } else {
    // Print header
    const header =
      padEnd("source", 15) + " " +
      padEnd("missing_summary", 15) + " " +
      padEnd("missing_perks", 13) + " " +
      padEnd("missing_skills", 14) + " " +
      padEnd("missing_html", 12) + " " +
      padEnd("total", 7);

    console.log(header);
    console.log("-".repeat(15) + " " + "-".repeat(15) + " " + "-".repeat(13) + " " + "-".repeat(14) + " " + "-".repeat(12) + " " + "-".repeat(7));

    // Print each source
    for (const stat of sourceStats) {
      const row =
        padEnd(stat.source, 15) + " " +
        padNumber(stat.missing_summary, 15) + " " +
        padNumber(stat.missing_perks, 13) + " " +
        padNumber(stat.missing_skills, 14) + " " +
        padNumber(stat.missing_html, 12) + " " +
        padNumber(stat.total, 7);

      console.log(row);
    }
  }

  console.log("\n✅ Enrich status report complete.");
  process.exit(0);
}

main().catch((err) => {
  console.error("❌ enrich-status failed:", err);
  process.exit(1);
});
