// scripts/integrity-checker.ts
//
// DATA INTEGRITY CHECKER — for WorkAnywhere.pro worker
//
// Purpose: Check integrity of data across companies, jobs, and company_insights tables
// Usage:
//   - Manual: pnpm integrity:check
//   - Cron (VPS): 0 2 * * * cd /opt/workanywhere-worker/workanywhere && pnpm integrity:check >> logs/integrity-check.log 2>&1
//
// Environment variables required:
//   - SUPABASE_URL (or NEXT_PUBLIC_SUPABASE_URL)
//   - SUPABASE_SERVICE_ROLE_KEY
//   - DISCORD_WEBHOOK_INTEGRITY (optional, falls back to DISCORD_WEBHOOK_URL)
//
// Exit codes:
//   - 0: Success (no errors, warnings are OK)
//   - 1: Errors found (severity "error" issues detected)
//
// ============================================================================
// IMPORTANT: JOB COUNT FILTER SYNCHRONIZATION
// ============================================================================
// This script must use the EXACT SAME job count filters as:
//   - lib/recalc-open-positions.ts (line 21-24)
//   - lib/companies/recalcCompanyInsights.ts (line 517-521)
//
// Current job count definition:
//   - Jobs with company_id IS NOT NULL
//   - NO other filters (no is_active, deleted_at, is_public, etc.)
//
// If you change the job count logic in recalc scripts, you MUST update
// this integrity checker as well, otherwise it will report false positives.
// ============================================================================
//

import * as dotenv from "dotenv";
import { createClient } from "@supabase/supabase-js";

// Load .env.local first, then fallback to .env
dotenv.config({ path: ".env.local" });
dotenv.config(); // fallback ke .env

// ============================================================================
// Types
// ============================================================================

type IssueSeverity = "info" | "warn" | "error";

type IssueType =
  | "job_count_mismatch"
  | "insights_missing"
  | "insights_mismatch"
  | "orphan_jobs_null_company"
  | "orphan_jobs_invalid_company"
  // ATS Health
  | "ats_stale_sync"
  | "ats_never_synced"
  | "ats_drop_to_zero"
  | "ats_job_count_mismatch"
  | "ats_health_query_error"
  // Volume Anomalies
  | "volume_zero_jobs_24h"
  | "volume_low_jobs_24h"
  | "volume_zero_by_source"
  | "volume_low_by_source"
  | "volume_query_error"
  // New Jobs
  | "new_jobs_check";

interface Issue {
  type: IssueType;
  severity: IssueSeverity;
  message: string;
  meta?: Record<string, any>;
}

interface Company {
  id: string;
  name: string;
  open_positions_count: number | null;
}

interface CompanyInsight {
  company_id: string;
  total_open_positions: number;
}

// ============================================================================
// Environment Setup
// ============================================================================

const SUPABASE_URL =
  process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL;
const SUPABASE_SERVICE_KEY =
  process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_KEY;
const DISCORD_WEBHOOK_URL =
  process.env.DISCORD_WEBHOOK_INTEGRITY || process.env.DISCORD_WEBHOOK_URL;

if (!SUPABASE_URL || !SUPABASE_SERVICE_KEY) {
  console.error("❌ Missing required environment variables:");
  console.error("   - SUPABASE_URL (or NEXT_PUBLIC_SUPABASE_URL)");
  console.error("   - SUPABASE_SERVICE_ROLE_KEY");
  process.exit(1);
}

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY, {
  auth: { persistSession: false },
});

// ============================================================================
// Check Functions
// ============================================================================

/**
 * Check for job count mismatches between companies.open_positions_count
 * and actual COUNT(*) from jobs table.
 *
 * IMPORTANT: Job count filters must stay in sync with:
 *   - lib/recalc-open-positions.ts (line 21-24)
 *   - lib/companies/recalcCompanyInsights.ts (line 517-521)
 *
 * Current filter definition:
 *   - Jobs with company_id IS NOT NULL
 *   - NO other filters (no is_active, deleted_at, is_public, etc.)
 *
 * Reports WARN (not ERROR) if difference > 5.
 * Count mismatches are statistical issues, not structural integrity problems.
 */
async function checkJobCountMismatch(): Promise<Issue[]> {
  const issues: Issue[] = [];

  try {
    // Fetch all companies with open_positions_count
    const { data: companies, error: companiesError } = await supabase
      .from("companies")
      .select("id, name, open_positions_count");

    if (companiesError) {
      issues.push({
        type: "job_count_mismatch",
        severity: "error",
        message: `Failed to fetch companies: ${companiesError.message}`,
      });
      return issues;
    }

    if (!companies || companies.length === 0) {
      return issues;
    }

    // For each company, count actual jobs
    // Batch them in chunks to avoid overwhelming the database
    const CHUNK_SIZE = 100;
    for (let i = 0; i < companies.length; i += CHUNK_SIZE) {
      const chunk = companies.slice(i, i + CHUNK_SIZE);
      const companyIds = chunk.map((c) => c.id);

      // Get actual job counts for this chunk
      // IMPORTANT: Use same filter as recalc-open-positions.ts
      const { data: jobCounts, error: jobCountsError } = await supabase
        .from("jobs")
        .select("company_id")
        .in("company_id", companyIds)
        .not("company_id", "is", null);

      if (jobCountsError) {
        issues.push({
          type: "job_count_mismatch",
          severity: "error",
          message: `Failed to fetch job counts: ${jobCountsError.message}`,
        });
        continue;
      }

      // Count jobs per company_id
      const actualCounts = new Map<string, number>();
      if (jobCounts) {
        for (const job of jobCounts) {
          const count = actualCounts.get(job.company_id) || 0;
          actualCounts.set(job.company_id, count + 1);
        }
      }

      // Compare with companies.open_positions_count
      for (const company of chunk) {
        const actualCount = actualCounts.get(company.id) || 0;
        const storedCount = company.open_positions_count || 0;
        const diff = Math.abs(actualCount - storedCount);

        if (diff > 5) {
          issues.push({
            type: "job_count_mismatch",
            severity: "warn",
            message: `[COUNT_MISMATCH_COMPANIES] Company "${company.name}" has ${storedCount} in open_positions_count but ${actualCount} actual jobs (diff: ${diff})`,
            meta: {
              company_id: company.id,
              company_name: company.name,
              stored_count: storedCount,
              actual_count: actualCount,
              difference: diff,
            },
          });
        }
      }
    }
  } catch (err: any) {
    issues.push({
      type: "job_count_mismatch",
      severity: "error",
      message: `Unexpected error in checkJobCountMismatch: ${err.message || String(err)}`,
    });
  }

  return issues;
}

/**
 * Check for insights mismatches:
 * 1. Companies with no company_insights row (ERROR - structural integrity issue)
 * 2. Companies where company_insights.total_open_positions != actual job count (WARN - statistical issue)
 *
 * IMPORTANT: Job count filters must stay in sync with:
 *   - lib/recalc-open-positions.ts (line 21-24)
 *   - lib/companies/recalcCompanyInsights.ts (line 517-521)
 *
 * Current filter definition:
 *   - Jobs with company_id IS NOT NULL
 *   - NO other filters (no is_active, deleted_at, is_public, etc.)
 */
async function checkInsightsMismatch(): Promise<Issue[]> {
  const issues: Issue[] = [];

  try {
    // Fetch all companies
    const { data: companies, error: companiesError } = await supabase
      .from("companies")
      .select("id, name, open_positions_count");

    if (companiesError) {
      issues.push({
        type: "insights_mismatch",
        severity: "error",
        message: `Failed to fetch companies: ${companiesError.message}`,
      });
      return issues;
    }

    if (!companies || companies.length === 0) {
      return issues;
    }

    // Fetch all company_insights
    const { data: insights, error: insightsError } = await supabase
      .from("company_insights")
      .select("company_id, total_open_positions");

    if (insightsError) {
      issues.push({
        type: "insights_mismatch",
        severity: "error",
        message: `Failed to fetch company_insights: ${insightsError.message}`,
      });
      return issues;
    }

    // Build map of company_id -> insight
    const insightsMap = new Map<string, CompanyInsight>();
    if (insights) {
      for (const insight of insights) {
        insightsMap.set(insight.company_id, insight);
      }
    }

    // Check each company in chunks
    const CHUNK_SIZE = 100;
    for (let i = 0; i < companies.length; i += CHUNK_SIZE) {
      const chunk = companies.slice(i, i + CHUNK_SIZE);
      const companyIds = chunk.map((c) => c.id);

      // Get actual job counts for this chunk
      // IMPORTANT: Use same filter as recalcCompanyInsights.ts
      const { data: jobCounts, error: jobCountsError } = await supabase
        .from("jobs")
        .select("company_id")
        .in("company_id", companyIds)
        .not("company_id", "is", null);

      if (jobCountsError) {
        issues.push({
          type: "insights_mismatch",
          severity: "error",
          message: `Failed to fetch job counts: ${jobCountsError.message}`,
        });
        continue;
      }

      // Count jobs per company_id
      const actualCounts = new Map<string, number>();
      if (jobCounts) {
        for (const job of jobCounts) {
          const count = actualCounts.get(job.company_id) || 0;
          actualCounts.set(job.company_id, count + 1);
        }
      }

      // Check each company
      for (const company of chunk) {
        const insight = insightsMap.get(company.id);
        const actualCount = actualCounts.get(company.id) || 0;

        // Check if insights row is missing
        if (!insight) {
          // Only report if company has jobs
          // This is a data quality issue but not critical - just WARN
          if (actualCount > 0) {
            issues.push({
              type: "insights_missing",
              severity: "warn",
              message: `[WARN][MISSING_INSIGHTS] Company "${company.name}" has ${actualCount} jobs but no company_insights row`,
              meta: {
                company_id: company.id,
                company_name: company.name,
                actual_count: actualCount,
              },
            });
          }
          continue;
        }

        // Check if insight total_open_positions matches actual count
        const insightCount = insight.total_open_positions;
        if (insightCount !== actualCount) {
          issues.push({
            type: "insights_mismatch",
            severity: "warn",
            message: `[COUNT_MISMATCH_INSIGHTS] Company "${company.name}" has ${insightCount} in company_insights.total_open_positions but ${actualCount} actual jobs`,
            meta: {
              company_id: company.id,
              company_name: company.name,
              insight_count: insightCount,
              actual_count: actualCount,
              difference: Math.abs(insightCount - actualCount),
            },
          });
        }
      }
    }
  } catch (err: any) {
    issues.push({
      type: "insights_mismatch",
      severity: "error",
      message: `Unexpected error in checkInsightsMismatch: ${err.message || String(err)}`,
    });
  }

  return issues;
}

/**
 * Check for orphan jobs:
 * 1. Jobs with company_id = NULL (WARN - data quality issue)
 * 2. Jobs with company_id that doesn't exist in companies table (WARN - data quality issue)
 */
async function checkOrphanJobs(): Promise<Issue[]> {
  const issues: Issue[] = [];

  try {
    // Check for jobs with NULL company_id
    const { count: nullCompanyCount, error: nullCountError } = await supabase
      .from("jobs")
      .select("*", { count: "exact", head: true })
      .is("company_id", null);

    if (nullCountError) {
      issues.push({
        type: "orphan_jobs_null_company",
        severity: "error",
        message: `Failed to count jobs with NULL company_id: ${nullCountError.message}`,
      });
    } else if (nullCompanyCount && nullCompanyCount > 0) {
      issues.push({
        type: "orphan_jobs_null_company",
        severity: "warn",
        message: `[WARN][ORPHAN_JOBS] Found ${nullCompanyCount} jobs with NULL company_id`,
        meta: {
          count: nullCompanyCount,
        },
      });
    }

    // Check for jobs with invalid company_id (company doesn't exist)
    // Strategy: Get all unique company_ids from jobs, then check if they exist in companies
    const { data: jobCompanyIds, error: jobCompanyIdsError } = await supabase
      .from("jobs")
      .select("company_id")
      .not("company_id", "is", null);

    if (jobCompanyIdsError) {
      issues.push({
        type: "orphan_jobs_invalid_company",
        severity: "error",
        message: `Failed to fetch job company_ids: ${jobCompanyIdsError.message}`,
      });
      return issues;
    }

    if (!jobCompanyIds || jobCompanyIds.length === 0) {
      return issues;
    }

    // Get unique company_ids from jobs
    const uniqueJobCompanyIds = Array.from(
      new Set(jobCompanyIds.map((j) => j.company_id))
    );

    // Get all company ids from companies table
    const { data: companies, error: companiesError } = await supabase
      .from("companies")
      .select("id");

    if (companiesError) {
      issues.push({
        type: "orphan_jobs_invalid_company",
        severity: "error",
        message: `Failed to fetch company ids: ${companiesError.message}`,
      });
      return issues;
    }

    const validCompanyIds = new Set(companies?.map((c) => c.id) || []);

    // Find orphan company_ids (exist in jobs but not in companies)
    const orphanCompanyIds = uniqueJobCompanyIds.filter(
      (id) => !validCompanyIds.has(id)
    );

    if (orphanCompanyIds.length > 0) {
      // Count jobs for each orphan company_id
      for (const orphanId of orphanCompanyIds) {
        const { count: orphanJobCount, error: orphanCountError } = await supabase
          .from("jobs")
          .select("*", { count: "exact", head: true })
          .eq("company_id", orphanId);

        if (!orphanCountError && orphanJobCount) {
          issues.push({
            type: "orphan_jobs_invalid_company",
            severity: "warn",
            message: `[WARN][ORPHAN_JOBS] Found ${orphanJobCount} jobs with invalid company_id "${orphanId}" (company doesn't exist)`,
            meta: {
              company_id: orphanId,
              job_count: orphanJobCount,
            },
          });
        }
      }
    }
  } catch (err: any) {
    issues.push({
      type: "orphan_jobs_invalid_company",
      severity: "error",
      message: `Unexpected error in checkOrphanJobs: ${err.message || String(err)}`,
    });
  }

  return issues;
}

/**
 * Check ATS (Applicant Tracking System) health
 *
 * Monitors sync status and job counts for ATS companies to detect:
 * - Stale syncs (not synced for > 48 hours)
 * - Never synced active ATS companies
 * - Sudden drops to zero jobs
 * - Significant job count mismatches
 */
async function checkAtsHealth(): Promise<Issue[]> {
  const issues: Issue[] = [];

  // Thresholds (adjust as needed)
  const STALE_SYNC_HOURS = 48; // ERROR if active ATS not synced for 48h
  const DROP_MIN_PREVIOUS_COUNT = 10; // ERROR if had >=10 jobs, now 0
  const MISMATCH_THRESHOLD = 0.5; // WARN if job count differs by >50%

  try {
    // Fetch all ATS companies with sync metadata
    const { data: atsCompanies, error: atsError } = await supabase
      .from("ats_companies")
      .select("id, company_name, ats_type, is_active, supabase_company_id, last_synced_at, last_sync_jobs_count");

    if (atsError) {
      issues.push({
        type: "ats_health_query_error",
        severity: "error",
        message: `Failed to fetch ATS companies: ${atsError.message}`,
      });
      return issues;
    }

    if (!atsCompanies || atsCompanies.length === 0) {
      // No ATS companies configured - not an error, just skip
      return issues;
    }

    // Get current job counts for all ATS companies
    const companyIds = atsCompanies
      .map((ats) => ats.supabase_company_id)
      .filter((id): id is string => id !== null);

    const { data: jobCounts, error: jobCountsError } = await supabase
      .from("jobs")
      .select("company_id")
      .in("company_id", companyIds)
      .not("company_id", "is", null);

    if (jobCountsError) {
      issues.push({
        type: "ats_health_query_error",
        severity: "error",
        message: `Failed to fetch job counts: ${jobCountsError.message}`,
      });
      return issues;
    }

    // Count jobs per company_id
    const currentCounts = new Map<string, number>();
    if (jobCounts) {
      for (const job of jobCounts) {
        const count = currentCounts.get(job.company_id) || 0;
        currentCounts.set(job.company_id, count + 1);
      }
    }

    // Check each ATS company
    const now = new Date();
    const staleThreshold = new Date(now.getTime() - STALE_SYNC_HOURS * 60 * 60 * 1000);

    for (const ats of atsCompanies) {
      // Skip inactive ATS companies
      if (!ats.is_active) {
        continue;
      }

      const currentJobCount = ats.supabase_company_id
        ? currentCounts.get(ats.supabase_company_id) || 0
        : 0;
      const lastSyncJobCount = ats.last_sync_jobs_count || 0;
      const lastSyncedAt = ats.last_synced_at ? new Date(ats.last_synced_at) : null;

      // Check 1: Never synced
      if (!lastSyncedAt) {
        issues.push({
          type: "ats_never_synced",
          severity: "warn",
          message: `ATS company "${ats.company_name}" (${ats.ats_type}) has never been synced`,
          meta: {
            ats_company_id: ats.id,
            company_name: ats.company_name,
            ats_type: ats.ats_type,
          },
        });
        continue;
      }

      // Check 2: Stale sync (not synced for > STALE_SYNC_HOURS)
      if (lastSyncedAt < staleThreshold) {
        const hoursSinceSync = Math.floor((now.getTime() - lastSyncedAt.getTime()) / (1000 * 60 * 60));
        issues.push({
          type: "ats_stale_sync",
          severity: "error",
          message: `ATS company "${ats.company_name}" (${ats.ats_type}) has not synced for ${hoursSinceSync} hours`,
          meta: {
            ats_company_id: ats.id,
            company_name: ats.company_name,
            ats_type: ats.ats_type,
            last_synced_at: ats.last_synced_at,
            hours_since_sync: hoursSinceSync,
          },
        });
      }

      // Check 3: Drop to zero (had >= DROP_MIN_PREVIOUS_COUNT jobs, now 0)
      if (lastSyncJobCount >= DROP_MIN_PREVIOUS_COUNT && currentJobCount === 0) {
        issues.push({
          type: "ats_drop_to_zero",
          severity: "error",
          message: `ATS company "${ats.company_name}" (${ats.ats_type}) dropped from ${lastSyncJobCount} jobs to 0`,
          meta: {
            ats_company_id: ats.id,
            company_name: ats.company_name,
            ats_type: ats.ats_type,
            previous_count: lastSyncJobCount,
            current_count: currentJobCount,
          },
        });
      }

      // Check 4: Job count mismatch (relative difference > MISMATCH_THRESHOLD)
      if (lastSyncJobCount > 0 && currentJobCount > 0) {
        const diff = Math.abs(currentJobCount - lastSyncJobCount);
        const relativeDiff = diff / lastSyncJobCount;

        if (relativeDiff > MISMATCH_THRESHOLD) {
          issues.push({
            type: "ats_job_count_mismatch",
            severity: "warn",
            message: `ATS company "${ats.company_name}" (${ats.ats_type}) has ${currentJobCount} jobs but last sync reported ${lastSyncJobCount} (${Math.round(relativeDiff * 100)}% difference)`,
            meta: {
              ats_company_id: ats.id,
              company_name: ats.company_name,
              ats_type: ats.ats_type,
              current_count: currentJobCount,
              last_sync_count: lastSyncJobCount,
              difference: diff,
              relative_diff_percent: Math.round(relativeDiff * 100),
            },
          });
        }
      }
    }
  } catch (err: any) {
    issues.push({
      type: "ats_health_query_error",
      severity: "error",
      message: `Unexpected error in checkAtsHealth: ${err.message || String(err)}`,
    });
  }

  return issues;
}

/**
 * Check new jobs created in the last 24 hours
 *
 * Returns a simple count of jobs created in the last 24 hours.
 * This is informational and does not generate issues.
 */
async function checkNewJobs(): Promise<{
  newJobs: number;
  status: "OK" | "EMPTY";
  message: string;
}> {
  try {
    // Query jobs created in the last 24 hours
    const { count: newJobsCount, error } = await supabase
      .from("jobs")
      .select("*", { count: "exact", head: true })
      .gte("created_at", new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString());

    if (error) {
      console.error(`❌ Failed to count new jobs: ${error.message}`);
      return {
        newJobs: 0,
        status: "EMPTY",
        message: `Failed to count new jobs: ${error.message}`,
      };
    }

    const count = newJobsCount || 0;

    return {
      newJobs: count,
      status: count > 0 ? "OK" : "EMPTY",
      message: count > 0
        ? `${count} new jobs created in the last 24 hours`
        : "No new jobs created in the last 24 hours",
    };
  } catch (err: any) {
    console.error(`❌ Error in checkNewJobs: ${err.message || String(err)}`);
    return {
      newJobs: 0,
      status: "EMPTY",
      message: `Error checking new jobs: ${err.message || String(err)}`,
    };
  }
}

/**
 * Check for volume anomalies in job ingestion
 *
 * Monitors job ingestion volume over the last 24 hours to detect:
 * - Zero jobs ingested (system-wide failure)
 * - Low volume (possible issue)
 * - Per-source anomalies (individual scraper failures)
 */
async function checkVolumeAnomalies(): Promise<Issue[]> {
  const issues: Issue[] = [];

  // Thresholds (adjust as needed)
  const MIN_JOBS_24H = 20; // WARN if total jobs < 20 in 24h
  const MIN_JOBS_PER_SOURCE = 5; // INFO if a source has < 5 jobs in 24h

  try {
    // Calculate 24h window
    const now = new Date();
    const twentyFourHoursAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000);

    // Check 1: Total jobs in last 24h
    const { count: totalJobs24h, error: totalCountError } = await supabase
      .from("jobs")
      .select("*", { count: "exact", head: true })
      .gte("created_at", twentyFourHoursAgo.toISOString());

    if (totalCountError) {
      issues.push({
        type: "volume_query_error",
        severity: "error",
        message: `Failed to count total jobs in 24h: ${totalCountError.message}`,
      });
      return issues;
    }

    if (totalJobs24h === 0) {
      issues.push({
        type: "volume_zero_jobs_24h",
        severity: "error",
        message: "Zero jobs ingested in the last 24 hours - system-wide failure",
        meta: {
          window_hours: 24,
          total_jobs: 0,
        },
      });
      return issues; // No point checking per-source if total is 0
    }

    if (totalJobs24h !== null && totalJobs24h < MIN_JOBS_24H) {
      issues.push({
        type: "volume_low_jobs_24h",
        severity: "warn",
        message: `Only ${totalJobs24h} jobs ingested in the last 24 hours (expected >= ${MIN_JOBS_24H})`,
        meta: {
          window_hours: 24,
          total_jobs: totalJobs24h,
          threshold: MIN_JOBS_24H,
        },
      });
    }

    // Check 2: Per-source breakdown
    const { data: sourceBreakdown, error: sourceError } = await supabase
      .from("jobs")
      .select("source")
      .gte("created_at", twentyFourHoursAgo.toISOString());

    if (sourceError) {
      issues.push({
        type: "volume_query_error",
        severity: "error",
        message: `Failed to fetch source breakdown: ${sourceError.message}`,
      });
      return issues;
    }

    if (!sourceBreakdown || sourceBreakdown.length === 0) {
      // Already caught by total count check above
      return issues;
    }

    // Count per source
    const sourceCounts = new Map<string, number>();
    for (const job of sourceBreakdown) {
      const source = job.source || "unknown";
      sourceCounts.set(source, (sourceCounts.get(source) || 0) + 1);
    }

    // Expected sources (based on project scrapers)
    const expectedSources = ["remotive", "remoteok", "wwr", "ats", "ashby", "greenhouse", "jobicy"];

    for (const source of expectedSources) {
      const count = sourceCounts.get(source) || 0;

      if (count === 0) {
        issues.push({
          type: "volume_zero_by_source",
          severity: "warn",
          message: `Source "${source}" has ingested 0 jobs in the last 24 hours`,
          meta: {
            source,
            window_hours: 24,
            job_count: 0,
          },
        });
      } else if (count < MIN_JOBS_PER_SOURCE) {
        issues.push({
          type: "volume_low_by_source",
          severity: "info",
          message: `Source "${source}" has only ingested ${count} jobs in the last 24 hours (expected >= ${MIN_JOBS_PER_SOURCE})`,
          meta: {
            source,
            window_hours: 24,
            job_count: count,
            threshold: MIN_JOBS_PER_SOURCE,
          },
        });
      }
    }
  } catch (err: any) {
    issues.push({
      type: "volume_query_error",
      severity: "error",
      message: `Unexpected error in checkVolumeAnomalies: ${err.message || String(err)}`,
    });
  }

  return issues;
}

// ============================================================================
// Reporting Functions
// ============================================================================

/**
 * Summarize issues into a human-readable report
 *
 * Issues are sorted by severity (error first, then warn, then info)
 * to ensure critical errors are always visible at the top of the summary.
 */
function summarizeIssues(issues: Issue[]): string {
  const errorCount = issues.filter((i) => i.severity === "error").length;
  const warnCount = issues.filter((i) => i.severity === "warn").length;
  const infoCount = issues.filter((i) => i.severity === "info").length;
  const totalCount = issues.length;

  if (totalCount === 0) {
    return "✅ Integrity check passed. No issues found.";
  }

  // Build header
  let summary = "";
  if (errorCount > 0) {
    summary += `🟥 Integrity check found ${totalCount} issue(s) (errors: ${errorCount}, warnings: ${warnCount})\n\n`;
  } else if (warnCount > 0) {
    summary += `🟨 Integrity check found ${totalCount} issue(s) (warnings: ${warnCount})\n\n`;
  } else {
    summary += `ℹ️ Integrity check found ${totalCount} issue(s) (info: ${infoCount})\n\n`;
  }

  // Sort issues by severity: error=0, warn=1, info=2
  // This ensures errors always appear at the top of the summary
  const severityOrder: Record<IssueSeverity, number> = {
    error: 0,
    warn: 1,
    info: 2,
  };

  const sortedIssues = [...issues].sort((a, b) => {
    return severityOrder[a.severity] - severityOrder[b.severity];
  });

  // List issues (max 50, increased from 20)
  const MAX_ISSUES_TO_SHOW = 50;
  const issuesToShow = sortedIssues.slice(0, MAX_ISSUES_TO_SHOW);

  for (const issue of issuesToShow) {
    const icon =
      issue.severity === "error" ? "❌" : issue.severity === "warn" ? "⚠️" : "ℹ️";
    const severityLabel = issue.severity.toUpperCase();
    summary += `${icon} [${severityLabel}] ${issue.message}\n`;
  }

  if (sortedIssues.length > MAX_ISSUES_TO_SHOW) {
    const remaining = sortedIssues.length - MAX_ISSUES_TO_SHOW;
    summary += `\n... and ${remaining} more issue(s).\n`;
  }

  return summary.trim();
}

/**
 * Send Discord notification for new jobs check
 */
async function sendNewJobsDiscordNotification(newJobsCheck: {
  newJobs: number;
  status: "OK" | "EMPTY";
  message: string;
}): Promise<void> {
  if (!DISCORD_WEBHOOK_URL) {
    console.warn(
      "⚠️ No Discord webhook URL configured (DISCORD_WEBHOOK_INTEGRITY or DISCORD_WEBHOOK_URL)"
    );
    return;
  }

  try {
    const color = newJobsCheck.newJobs > 0 ? 3066993 : 16776960; // Green: 3066993, Yellow: 16776960

    const embed = {
      title: "New Jobs (24h)",
      color: color,
      fields: [
        {
          name: "New Jobs",
          value: `${newJobsCheck.newJobs}`,
          inline: true,
        },
        {
          name: "Status",
          value: newJobsCheck.status,
          inline: true,
        },
      ],
      timestamp: new Date().toISOString(),
    };

    const payload = {
      embeds: [embed],
    };

    const response = await fetch(DISCORD_WEBHOOK_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      const responseText = await response.text().catch(() => "(unable to read response body)");
      console.error(`❌ Failed to send new jobs Discord notification:`);
      console.error(`   Status: ${response.status} ${response.statusText}`);
      console.error(`   Response body: ${responseText}`);
    } else {
      console.log("✅ New jobs Discord notification sent successfully");
    }
  } catch (err: any) {
    console.error(
      `❌ Error sending new jobs Discord notification: ${err.message || String(err)}`
    );
  }
}

/**
 * Send Discord report via webhook
 *
 * Discord has a 2000 character limit for message content.
 * If the summary is too long, it will be truncated with a notice.
 */
async function sendDiscordReport(
  summaryText: string,
  issues: Issue[]
): Promise<void> {
  if (!DISCORD_WEBHOOK_URL) {
    console.warn(
      "⚠️ No Discord webhook URL configured (DISCORD_WEBHOOK_INTEGRITY or DISCORD_WEBHOOK_URL)"
    );
    return;
  }

  try {
    const errorCount = issues.filter((i) => i.severity === "error").length;
    const warnCount = issues.filter((i) => i.severity === "warn").length;

    // Build Discord message header
    let discordMessage = `**Data Integrity Check Report**\n\n`;
    discordMessage += `Timestamp: \`${new Date().toISOString()}\`\n`;
    discordMessage += `Total issues: **${issues.length}**\n`;
    discordMessage += `Errors: **${errorCount}** | Warnings: **${warnCount}**\n\n`;

    // Discord content limit is 2000 characters
    // Keep margin for header + footer + truncation notice
    const DISCORD_MAX_CONTENT_LENGTH = 1900;
    const headerLength = discordMessage.length;
    const truncationNotice = "\n\n... (truncated Discord report, full summary is available in logs)";
    const availableSpace = DISCORD_MAX_CONTENT_LENGTH - headerLength - truncationNotice.length;

    // Add summary with truncation if needed
    if (summaryText.length > availableSpace) {
      const truncatedSummary = summaryText.substring(0, availableSpace);
      discordMessage += truncatedSummary + truncationNotice;
      console.log(`⚠️ Discord message truncated (${summaryText.length} → ${truncatedSummary.length} chars)`);
    } else {
      discordMessage += summaryText;
    }

    // Ensure final message doesn't exceed limit
    if (discordMessage.length > 2000) {
      discordMessage = discordMessage.substring(0, 1950) + "\n\n... (content too long, truncated)";
      console.warn(`⚠️ Discord message still too long after truncation, applying hard limit`);
    }

    const payload = { content: discordMessage };

    const response = await fetch(DISCORD_WEBHOOK_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      // Enhanced error logging for debugging
      const responseText = await response.text().catch(() => "(unable to read response body)");
      console.error(`❌ Failed to send Discord alert:`);
      console.error(`   Status: ${response.status} ${response.statusText}`);
      console.error(`   Response body: ${responseText}`);
      console.error(`   Message length: ${discordMessage.length} characters`);
      console.error(`   Payload preview: ${discordMessage.substring(0, 200)}...`);
    } else {
      console.log("✅ Discord report sent successfully");
    }
  } catch (err: any) {
    console.error(
      `❌ Error sending Discord report: ${err.message || String(err)}`
    );
  }
}

// ============================================================================
// Main Function
// ============================================================================

async function main(): Promise<void> {
  const startTime = Date.now();
  console.log(`🔍 Starting integrity check at ${new Date().toISOString()}\n`);

  // Run all checks in parallel
  const [
    jobCountIssues,
    insightsIssues,
    orphanIssues,
    atsHealthIssues,
    volumeIssues,
    newJobsCheck,
  ] = await Promise.all([
    checkJobCountMismatch(),
    checkInsightsMismatch(),
    checkOrphanJobs(),
    checkAtsHealth(),
    checkVolumeAnomalies(),
    checkNewJobs(),
  ]);

  // Combine all issues
  const allIssues: Issue[] = [
    ...jobCountIssues,
    ...insightsIssues,
    ...orphanIssues,
    ...atsHealthIssues,
    ...volumeIssues,
  ];

  // Generate summary
  const summary = summarizeIssues(allIssues);

  // Log to console
  console.log("\n" + "=".repeat(70));
  console.log(summary);
  console.log("=".repeat(70));

  // Log new jobs check result
  console.log(`\n📊 ${newJobsCheck.message}`);

  // Send Discord notifications
  await sendDiscordReport(summary, allIssues);
  await sendNewJobsDiscordNotification(newJobsCheck);

  // Calculate duration
  const duration = ((Date.now() - startTime) / 1000).toFixed(2);
  console.log(`\n⏱️ Integrity check completed in ${duration}s`);

  // Set exit code based on error count
  const errorCount = allIssues.filter((i) => i.severity === "error").length;
  if (errorCount > 0) {
    console.log(`\n❌ Exiting with code 1 (${errorCount} errors found)`);
    process.exitCode = 1;
  } else {
    console.log("\n✅ Exiting with code 0 (no errors)");
    process.exitCode = 0;
  }
}

// ============================================================================
// Entry Point
// ============================================================================

main().catch((err) => {
  console.error("❌ Fatal error in integrity checker:", err);
  process.exitCode = 1;
});
