// Usage:
// 1) Ensure env: NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY
// 2) Run: npm run sync:ats
//
// This script syncs jobs directly from company ATS systems (Greenhouse, Lever, Workable)
// and optionally from Jobicy JSON API. It is idempotent and safe to run multiple times per day.
//
// ============================================================================
// DATABASE MIGRATION SQL - Run these in Supabase SQL editor first:
// ============================================================================
//
// See: supabase-ats-companies-migration.sql (creates ats_companies table)
// See: supabase-jobs-ats-migration.sql (adds source_job_id, source_posted_at, is_ats columns)
//
// ============================================================================

import * as dotenv from "dotenv";
dotenv.config({ path: ".env.local" });
import { createClient } from "@supabase/supabase-js";
import axios from "axios";
import Parser from "rss-parser";
import { makeJobChecksum } from "../lib/hash";
import { cleanDescription } from "../lib/text";
import { decodeHtmlEntities, stripHtml, sanitizeJobHtml } from "../lib/html";
import { sendCronDiscordLog } from "../lib/discord/cronLog";
import { inferJobCategoriesFromTitle } from "../lib/jobs/classifyCategory";
import { generateCompanySlug } from "../lib/generateCompanySlug";
import { buildJobSlug } from "../lib/slug";

type AtsType = "greenhouse" | "lever" | "workable" | "jobicy" | "ashby";

interface AtsCompany {
  id: string;
  company_name: string;
  slug: string;
  ats_type: AtsType;
  base_url: string;
  supabase_company_id: string | null;
  is_active: boolean;
}

interface NormalizedAtsJob {
  source: AtsType;
  source_job_id: string | null;
  source_url: string;
  title: string;
  company_name: string;
  location: string | null;
  remote_policy: string | null;
  description_html: string | null;
  description_text: string;
  posted_at: Date | null;
  employment_type: string | null;
}

interface GreenhouseJob {
  id: number;
  absolute_url: string;
  title: string;
  location?: { name: string };
  content?: string;
  updated_at?: string;
  created_at?: string;
  departments?: Array<{ name: string }>;
}

interface GreenhouseResponse {
  jobs: GreenhouseJob[];
}

interface LeverRSSItem {
  title?: string;
  link?: string;
  pubDate?: string;
  description?: string;
  content?: string;
  ["content:encoded"]?: string;
  guid?: string;
  category?: string | string[];
}

interface WorkableRSSItem {
  title?: string;
  link?: string;
  pubDate?: string;
  description?: string;
  content?: string;
  ["content:encoded"]?: string;
  guid?: string;
  category?: string | string[];
}

interface JobicyJob {
  id: number;
  url: string;
  jobTitle: string;
  companyName: string;
  companyLogo?: string;
  jobIndustry?: string;
  jobType?: string;
  jobGeo?: string;
  jobLevel?: string;
  jobExcerpt?: string;
  jobDescription?: string;
  pubDate?: string;
  annualSalaryMin?: number;
  annualSalaryMax?: number;
  salaryCurrency?: string;
}

interface JobicyResponse {
  jobs: JobicyJob[];
}

interface AshbyJob {
  id: string;
  title: string;
  descriptionHtml?: string;
  descriptionPlain?: string;
  location?: { name: string };
  jobUrl: string;
  publishedAt: string;
}

interface AshbyResponse {
  jobs?: AshbyJob[];
  error?: string;
}

// Helper: Sleep for rate limiting
function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// Helper: Parse date safely
function parseDate(dateStr: string | null | undefined): Date | null {
  if (!dateStr) return null;
  const date = new Date(dateStr);
  return isNaN(date.getTime()) ? null : date;
}

// Helper: Extract job ID from URL or use provided ID
function extractJobId(url: string, fallbackId?: string | number): string | null {
  if (fallbackId) return String(fallbackId);
  // Try to extract ID from URL patterns
  const match = url.match(/\/(\d+)(?:\/|$)/);
  return match ? match[1] : null;
}

// Configuration from environment variables
const MAX_JOBS_PER_COMPANY = Number(process.env.ATS_MAX_JOBS_PER_COMPANY ?? "200");
const MAX_TOTAL_JOBS_PER_RUN = Number(process.env.ATS_MAX_TOTAL_JOBS_PER_RUN ?? "200");

// Helper: Build Greenhouse jobs URL with content parameter
function buildGreenhouseJobsUrl(baseUrl: string): string {
  const normalizedBase = baseUrl.replace(/\/$/, ""); // remove trailing slash
  return `${normalizedBase}/jobs?content=true`;
}

// Fetch Greenhouse jobs
async function fetchGreenhouseJobs(baseUrl: string): Promise<NormalizedAtsJob[]> {
  const jobsUrl = buildGreenhouseJobsUrl(baseUrl);
  console.log(`  📡 Fetching from: ${jobsUrl}`);

  try {
    const response = await axios.get<GreenhouseResponse>(jobsUrl, {
      headers: {
        "User-Agent": "Mozilla/5.0 (compatible; WorkAnywhere/1.0)",
      },
      timeout: 30000,
    });

    if (!response.data || !Array.isArray(response.data.jobs)) {
      throw new Error("Invalid Greenhouse API response: expected jobs array");
    }

    const normalized: NormalizedAtsJob[] = [];

    for (const job of response.data.jobs) {
      if (!job.title || !job.absolute_url) {
        console.warn(`  ⚠️  Skipping Greenhouse job (missing title or url)`);
        continue;
      }

      const location = job.location?.name || null;
      const remotePolicy = location?.toLowerCase().includes("remote")
        ? "remote"
        : location?.toLowerCase().includes("hybrid")
        ? "hybrid"
        : null;

      const rawContent = job.content || "";
      // Decode HTML entities FIRST before sanitizing
      const decodedContent = decodeHtmlEntities(rawContent);
      const sanitizedHtml = sanitizeJobHtml(decodedContent);
      const descriptionText = sanitizedHtml
        ? cleanDescription(stripHtml(sanitizedHtml))
        : "";

      // Debug log for specific job
      if (job.title?.includes("Manager, Head of Risk Standards")) {
        console.log("DEBUG GH RAW:", rawContent.slice(0, 200));
        console.log("DEBUG GH DECODED:", decodedContent.slice(0, 200));
        console.log("DEBUG GH SANITIZED:", sanitizedHtml.slice(0, 200));
      }

      const postedAt = parseDate(job.updated_at || job.created_at);

      normalized.push({
        source: "greenhouse",
        source_job_id: String(job.id),
        source_url: job.absolute_url,
        title: decodeHtmlEntities(job.title.trim()),
        company_name: "", // Will be set from ats_companies.company_name
        location: location ? decodeHtmlEntities(location) : null,
        remote_policy: remotePolicy,
        description_html: sanitizedHtml || null,
        description_text: descriptionText,
        posted_at: postedAt,
        employment_type: null,
      });
    }

    return normalized;
  } catch (error) {
    if (axios.isAxiosError(error)) {
      throw new Error(
        `Greenhouse API error: ${error.message}${error.response ? ` (Status: ${error.response.status})` : ""}`
      );
    }
    throw error;
  }
}

// Fetch Lever jobs (RSS feed)
async function fetchLeverJobs(baseUrl: string): Promise<NormalizedAtsJob[]> {
  console.log(`  📡 Fetching from: ${baseUrl}`);

  try {
    const parser = new Parser<LeverRSSItem>({
      customFields: {
        item: ["content:encoded"],
      },
    });

    const feed = await parser.parseURL(baseUrl);

    if (!feed.items || !Array.isArray(feed.items)) {
      throw new Error("Invalid Lever RSS feed: expected items array");
    }

    const normalized: NormalizedAtsJob[] = [];

    for (const item of feed.items) {
      if (!item.title || !item.link) {
        console.warn(`  ⚠️  Skipping Lever job (missing title or link)`);
        continue;
      }

      const sourceJobId = item.guid
        ? extractJobId(item.guid, item.guid)
        : extractJobId(item.link);

      const rawContent =
        (item as any)["content:encoded"] || item.content || item.description || "";
      // Decode HTML entities FIRST before sanitizing
      const decodedContent = decodeHtmlEntities(rawContent);
      const sanitizedHtml = sanitizeJobHtml(decodedContent);
      const descriptionText = sanitizedHtml
        ? cleanDescription(stripHtml(sanitizedHtml))
        : "";

      const postedAt = parseDate(item.pubDate);

      // Try to extract location from categories or description
      let location: string | null = null;
      if (item.category) {
        const categories = Array.isArray(item.category) ? item.category : [item.category];
        location = categories.find((cat) =>
          typeof cat === "string" && cat.length > 0 && cat.length < 100
        ) as string | undefined || null;
      }

      const remotePolicy = location?.toLowerCase().includes("remote")
        ? "remote"
        : null;

      normalized.push({
        source: "lever",
        source_job_id: sourceJobId,
        source_url: item.link,
        title: decodeHtmlEntities(item.title.trim()),
        company_name: "", // Will be set from ats_companies.company_name
        location: location ? decodeHtmlEntities(location) : null,
        remote_policy: remotePolicy,
        description_html: sanitizedHtml || null,
        description_text: descriptionText,
        posted_at: postedAt,
        employment_type: null,
      });
    }

    return normalized;
  } catch (error) {
    throw new Error(`Lever RSS error: ${error instanceof Error ? error.message : String(error)}`);
  }
}

// Fetch Workable jobs (RSS feed)
async function fetchWorkableJobs(baseUrl: string): Promise<NormalizedAtsJob[]> {
  console.log(`  📡 Fetching from: ${baseUrl}`);

  try {
    const parser = new Parser<WorkableRSSItem>({
      customFields: {
        item: ["content:encoded"],
      },
    });

    const feed = await parser.parseURL(baseUrl);

    if (!feed.items || !Array.isArray(feed.items)) {
      throw new Error("Invalid Workable RSS feed: expected items array");
    }

    const normalized: NormalizedAtsJob[] = [];

    for (const item of feed.items) {
      if (!item.title || !item.link) {
        console.warn(`  ⚠️  Skipping Workable job (missing title or link)`);
        continue;
      }

      const sourceJobId = item.guid
        ? extractJobId(item.guid, item.guid)
        : extractJobId(item.link);

      const rawContent =
        (item as any)["content:encoded"] || item.content || item.description || "";
      // Decode HTML entities FIRST before sanitizing
      const decodedContent = decodeHtmlEntities(rawContent);
      const sanitizedHtml = sanitizeJobHtml(decodedContent);
      const descriptionText = sanitizedHtml
        ? cleanDescription(stripHtml(sanitizedHtml))
        : "";

      const postedAt = parseDate(item.pubDate);

      // Try to extract location from categories or description
      let location: string | null = null;
      if (item.category) {
        const categories = Array.isArray(item.category) ? item.category : [item.category];
        location = categories.find((cat) =>
          typeof cat === "string" && cat.length > 0 && cat.length < 100
        ) as string | undefined || null;
      }

      const remotePolicy = location?.toLowerCase().includes("remote")
        ? "remote"
        : null;

      normalized.push({
        source: "workable",
        source_job_id: sourceJobId,
        source_url: item.link,
        title: decodeHtmlEntities(item.title.trim()),
        company_name: "", // Will be set from ats_companies.company_name
        location: location ? decodeHtmlEntities(location) : null,
        remote_policy: remotePolicy,
        description_html: sanitizedHtml || null,
        description_text: descriptionText,
        posted_at: postedAt,
        employment_type: null,
      });
    }

    return normalized;
  } catch (error) {
    throw new Error(`Workable RSS error: ${error instanceof Error ? error.message : String(error)}`);
  }
}

// Fetch Ashby jobs (JSON API)
async function fetchAshbyJobs(baseUrl: string): Promise<NormalizedAtsJob[]> {
  console.log(`  📡 Fetching from: ${baseUrl}`);

  try {
    const response = await axios.get<AshbyResponse>(baseUrl, {
      headers: {
        "User-Agent": "Mozilla/5.0 (compatible; WorkAnywhere/1.0)",
        Accept: "application/json",
      },
      timeout: 30000,
    });

    // Validate response structure
    if (!response.data) {
      throw new Error("Invalid Ashby API response: missing data");
    }

    // Skip if error response
    if (response.data.error) {
      throw new Error(`Ashby API error: ${response.data.error}`);
    }

    // Ashby API returns jobs directly in response.data.jobs
    const jobs = response.data.jobs;
    
    if (!jobs || !Array.isArray(jobs)) {
      throw new Error("Invalid Ashby API response: expected jobs array");
    }

    const normalized: NormalizedAtsJob[] = [];

    for (const job of jobs) {
      if (!job.title || !job.jobUrl) {
        console.warn(`  ⚠️  Skipping Ashby job (missing title or jobUrl)`);
        continue;
      }

      const locationName = job.location?.name || null;
      const location = locationName ? decodeHtmlEntities(locationName) : "Remote";
      const remotePolicy = locationName?.toLowerCase().includes("remote")
        ? "remote"
        : locationName?.toLowerCase().includes("hybrid")
        ? "hybrid"
        : null;

      const rawContent = job.descriptionHtml || job.descriptionPlain || "";
      // Decode HTML entities FIRST before sanitizing
      const decodedContent = decodeHtmlEntities(rawContent);
      const sanitizedHtml = sanitizeJobHtml(decodedContent);
      const descriptionText = sanitizedHtml
        ? cleanDescription(stripHtml(sanitizedHtml))
        : cleanDescription(job.descriptionPlain || "");

      const postedAt = parseDate(job.publishedAt);

      normalized.push({
        source: "ashby",
        source_job_id: job.id,
        source_url: job.jobUrl,
        title: decodeHtmlEntities(job.title.trim()),
        company_name: "", // Will be set from ats_companies.company_name
        location,
        remote_policy: remotePolicy,
        description_html: sanitizedHtml || null,
        description_text: descriptionText,
        posted_at: postedAt,
        employment_type: null,
      });
    }

    return normalized;
  } catch (error) {
    if (axios.isAxiosError(error)) {
      // Handle 404 gracefully (company may have removed their job board)
      if (error.response?.status === 404) {
        console.warn(`  ⚠️  Ashby API returned 404, skipping`);
        return [];
      }
      throw new Error(
        `Ashby API error: ${error.message}${error.response ? ` (Status: ${error.response.status})` : ""}`
      );
    }
    throw error;
  }
}

// Fetch Jobicy jobs (JSON API)
async function fetchJobicyJobs(baseUrl: string): Promise<NormalizedAtsJob[]> {
  console.log(`  📡 Fetching from: ${baseUrl}`);

  try {
    const response = await axios.get<JobicyResponse>(baseUrl, {
      headers: {
        "User-Agent": "Mozilla/5.0 (compatible; WorkAnywhere/1.0)",
      },
      timeout: 30000,
    });

    if (!response.data || !Array.isArray(response.data.jobs)) {
      throw new Error("Invalid Jobicy API response: expected jobs array");
    }

    const normalized: NormalizedAtsJob[] = [];

    for (const job of response.data.jobs) {
      // Validate required fields using correct API field names
      if (!job.jobTitle || !job.url || !job.companyName) {
        console.warn(`  ⚠️  Skipping Jobicy job (missing title, url, or company)`);
        continue;
      }

      // Map to normalized fields
      const title = decodeHtmlEntities(job.jobTitle.trim());
      const sourceUrl = job.url;
      const companyName = decodeHtmlEntities(job.companyName.trim());
      const sourceJobId = job.id ? String(job.id) : null;

      // Location: use jobGeo, fallback to "Remote" or "Anywhere"
      let location: string | null = job.jobGeo?.trim() || null;
      if (!location || location.length === 0) {
        location = "Remote";
      } else {
        location = decodeHtmlEntities(location);
      }

      // Remote policy: derive from jobGeo
      let remotePolicy: string | null = null;
      const jobGeoLower = job.jobGeo?.toLowerCase() || "";
      if (
        jobGeoLower.includes("remote") ||
        jobGeoLower.includes("anywhere") ||
        jobGeoLower === "anywhere" ||
        location.toLowerCase().includes("remote") ||
        location.toLowerCase().includes("anywhere")
      ) {
        remotePolicy = "remote";
      }

      // Description: use jobDescription (HTML)
      const rawContent = job.jobDescription || "";
      // Decode HTML entities FIRST before sanitizing
      const decodedContent = decodeHtmlEntities(rawContent);
      const sanitizedHtml = sanitizeJobHtml(decodedContent);
      const descriptionText = sanitizedHtml
        ? cleanDescription(stripHtml(sanitizedHtml))
        : "";

      // Posted date: use pubDate (primary), parse as UTC
      const postedAt = parseDate(job.pubDate);

      // Build normalized job
      const normalizedJob: NormalizedAtsJob = {
        source: "jobicy",
        source_job_id: sourceJobId,
        source_url: sourceUrl,
        title,
        company_name: companyName,
        location,
        remote_policy: remotePolicy,
        description_html: sanitizedHtml || null,
        description_text: descriptionText,
        posted_at: postedAt,
        employment_type: job.jobType || null,
      };

      // Final validation on normalized object
      if (!normalizedJob.title || !normalizedJob.source_url || !normalizedJob.company_name) {
        console.warn(`  ⚠️  Skipping Jobicy job (normalized validation failed)`);
        continue;
      }

      normalized.push(normalizedJob);
    }

    return normalized;
  } catch (error) {
    if (axios.isAxiosError(error)) {
      throw new Error(
        `Jobicy API error: ${error.message}${error.response ? ` (Status: ${error.response.status})` : ""}`
      );
    }
    throw error;
  }
}

// Ensure a Supabase company exists for an ATS company, creating or linking as needed
async function ensureSupabaseCompanyForAtsCompany(
  atsCompany: AtsCompany,
  supabase: any
): Promise<{ id: string; name: string } | null> {
  // If supabase_company_id is already set, verify it exists
  if (atsCompany.supabase_company_id) {
    const { data: existingCompany } = await supabase
      .from("companies")
      .select("id, name")
      .eq("id", atsCompany.supabase_company_id)
      .single();

    if (existingCompany) {
      return existingCompany as { id: string; name: string };
    }

    // If it doesn't exist, log a warning and continue without updating
    // (The FK will be cleared on next successful match or can be cleaned up manually)
    console.warn(
      `⚠️  ATS company ${atsCompany.id} references non-existent company ${atsCompany.supabase_company_id}, skipping FK cleanup`
    );
  }

  // Try to find a company by case-insensitive name match
  const { data: matchedCompany } = await supabase
    .from("companies")
    .select("id, name")
    .ilike("name", atsCompany.company_name)
    .limit(1)
    .maybeSingle();

  if (matchedCompany) {
    // Update ats_companies with the matched company ID
    const companyId = (matchedCompany as { id: string; name: string }).id;
    const updatePayload: any = { supabase_company_id: companyId };
    await (supabase.from("ats_companies") as any)
      .update(updatePayload)
      .eq("id", atsCompany.id);

    return matchedCompany as { id: string; name: string };
  }

  // No match found, create a new company
  const companySlug = generateCompanySlug(atsCompany.company_name);
  const { data: newCompany, error: insertError } = await (supabase.from("companies") as any)
    .insert({
      name: atsCompany.company_name,
      slug: companySlug,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    })
    .select("id, name")
    .single();

  if (insertError || !newCompany) {
    console.error(
      `❌ Failed to create company for ${atsCompany.company_name}:`,
      insertError?.message || "Unknown error"
    );
    return null;
  }

  // Update ats_companies with the new company ID
  const companyId = (newCompany as { id: string; name: string }).id;
  const updatePayload: any = { supabase_company_id: companyId };
  await (supabase.from("ats_companies") as any)
    .update(updatePayload)
    .eq("id", atsCompany.id);

  return newCompany as { id: string; name: string };
}

// Resolve company_id from company name or use provided supabase_company_id
// DEPRECATED: Use ensureSupabaseCompanyForAtsCompany instead
async function resolveCompanyId(
  supabase: ReturnType<typeof createClient>,
  companyName: string,
  supabaseCompanyId: string | null
): Promise<string | null> {
  // If supabase_company_id is provided, use it directly
  if (supabaseCompanyId) {
    const { data } = await (supabase.from("companies") as any)
      .select("id")
      .eq("id", supabaseCompanyId)
      .single();

    if (data) return (data as { id: string }).id;
  }

  // Otherwise, try to match by exact name
  const { data } = await (supabase.from("companies") as any)
    .select("id")
    .eq("name", companyName)
    .limit(1)
    .single();

  return (data as { id: string } | null)?.id || null;
}

// Helper: Update last sync metadata for an ATS company
async function updateAtsCompanyLastSync(opts: {
  atsCompanyId: string;
  jobsProcessed: number;
  errorMessage?: string | null;
  supabase: any;
}): Promise<void> {
  const { atsCompanyId, jobsProcessed, errorMessage, supabase: supabaseClient } = opts;

  const { error } = await supabaseClient
    .from("ats_companies")
    .update({
      last_synced_at: new Date().toISOString(),
      last_sync_jobs_count: jobsProcessed,
      last_sync_error: errorMessage ?? null,
    })
    .eq("id", atsCompanyId);

  if (error) {
    console.error(
      `[ATS] Failed to update last sync meta for ats_company ${atsCompanyId}:`,
      error.message
    );
  }
}

// Mark aggregator jobs as duplicates when there's a matching ATS job
// Matching logic: same company_id + same title (case-insensitive) + same location (case-insensitive)
async function markAggregatorDuplicatesForAtsJobs(
  supabase: any
): Promise<{ marked: number; cleaned: number }> {
  // Fetch all ATS jobs
  const { data: atsJobs, error: atsError } = await (supabase.from("jobs") as any)
    .select("id, company_id, company, title, location")
    .eq("is_ats", true);

  if (atsError || !atsJobs || atsJobs.length === 0) {
    return { marked: 0, cleaned: 0 };
  }

  let marked = 0;

  // Step 1: Mark aggregator jobs as duplicates when matching ATS job exists
  for (const atsJob of atsJobs as Array<{ id: string; company_id: string | null; company: string; title: string; location: string | null }>) {
    // Build query to find matching aggregator jobs
    let matchQuery = (supabase.from("jobs") as any)
      .select("id")
      .eq("is_ats", false)
      .eq("is_duplicate_of_ats", false)
      .ilike("title", atsJob.title.trim());

    // Match by company_id if available, otherwise by company name
    if (atsJob.company_id) {
      matchQuery = matchQuery.eq("company_id", atsJob.company_id);
    } else if (atsJob.company) {
      matchQuery = matchQuery.ilike("company", atsJob.company.trim());
    }

    // Match location (handle nulls)
    if (atsJob.location) {
      matchQuery = matchQuery.ilike("location", atsJob.location.trim());
    } else {
      matchQuery = matchQuery.or("location.is.null,location.eq.");
    }

    const { data: matches, error: matchError } = await matchQuery;
    
    if (!matchError && matches && matches.length > 0) {
      const ids = (matches as Array<{ id: string }>).map(m => m.id);
      const { error: updateError } = await (supabase.from("jobs") as any)
        .update({ is_duplicate_of_ats: true })
        .in("id", ids);
      
      if (!updateError) {
        marked += ids.length;
      }
    }
  }

  // Step 2: Cleanup: reset duplicate flags for jobs that no longer have matching ATS jobs
  const { data: duplicateJobs, error: dupError } = await (supabase.from("jobs") as any)
    .select("id, company_id, company, title, location")
    .eq("is_duplicate_of_ats", true)
    .eq("is_ats", false);

  if (dupError || !duplicateJobs || duplicateJobs.length === 0) {
    return { marked, cleaned: 0 };
  }

  let cleaned = 0;
  for (const dupJob of duplicateJobs as Array<{ id: string; company_id: string | null; company: string; title: string; location: string | null }>) {
    // Check if matching ATS job still exists
    let checkQuery = (supabase.from("jobs") as any)
      .select("id")
      .eq("is_ats", true)
      .ilike("title", dupJob.title.trim());

    if (dupJob.company_id) {
      checkQuery = checkQuery.eq("company_id", dupJob.company_id);
    } else if (dupJob.company) {
      checkQuery = checkQuery.ilike("company", dupJob.company.trim());
    }

    if (dupJob.location) {
      checkQuery = checkQuery.ilike("location", dupJob.location.trim());
    } else {
      checkQuery = checkQuery.or("location.is.null,location.eq.");
    }

    const { data: matches } = await checkQuery;
    
    // If no matching ATS job found, reset the flag
    if (!matches || matches.length === 0) {
      const { error: updateError } = await (supabase.from("jobs") as any)
        .update({ is_duplicate_of_ats: false })
        .eq("id", dupJob.id);
      
      if (!updateError) {
        cleaned++;
      }
    }
  }

  return { marked, cleaned };
}

// Exported function to run deduplication as a standalone cron job
export async function runDeduplicateJobs(): Promise<void> {
  console.log("🧹 Running deduplication...");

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

  try {
    const dedupResult = await markAggregatorDuplicatesForAtsJobs(supabase);
    console.log(`   ✅ Marked ${dedupResult.marked} aggregator jobs as duplicates`);
    console.log(`   🧹 Cleaned up ${dedupResult.cleaned} stale duplicate flags`);
    console.log("✅ Deduplication finished.");
  } catch (error) {
    console.error("❌ Error during deduplication:", error instanceof Error ? error.message : error);
    throw error;
  }
}

// Main sync function
export async function runSyncAts(): Promise<void> {
  console.log("🚀 Starting ATS sync pipeline...\n");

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

  // Fetch active ATS configs
  console.log("📋 Fetching active ATS company configurations...");
  const { data: atsCompanies, error: fetchError } = await supabase
    .from("ats_companies")
    .select("*")
    .eq("is_active", true)
    .order("company_name", { ascending: true });

  if (fetchError) {
    throw new Error(`Error fetching ATS companies: ${fetchError.message}`);
  }

  if (!atsCompanies || atsCompanies.length === 0) {
    console.log("✅ No active ATS companies found. Exiting.");
    // Send Discord log for empty result
    await sendCronDiscordLog({
      job: "sync-ats",
      status: "success",
      stats: {
        fetched: 0,
        processed: 0,
        inserted: 0,
        updated: 0,
        skipped: 0,
      },
      note: "No active ATS companies found",
    });
    return;
  }

  console.log(`📊 Found ${atsCompanies.length} active ATS company(ies)\n`);

  // Statistics
  let totalFetched = 0;
  let totalInserted = 0;
  let totalUpdated = 0;
  let totalSkipped = 0;
  let totalErrors = 0;
  let duplicateKeyErrors = 0; // Track duplicate key errors separately
  let totalProcessedThisRun = 0;

  // Process each ATS company
  for (const atsCompany of atsCompanies) {
    // Check global limit before processing company
    const remaining = MAX_TOTAL_JOBS_PER_RUN - totalProcessedThisRun;
    if (remaining <= 0) {
      console.log(
        `⏹️ Reached global ATS limit (MAX_TOTAL=${MAX_TOTAL_JOBS_PER_RUN}), skipping remaining companies in this run.`
      );
      break;
    }
    
    let inserted = 0;
    let updated = 0;
    let skipped = 0;
    let errorMessage: string | null = null;

    try {
      console.log(
        `\n🏢 Processing: ${atsCompany.company_name} (${atsCompany.ats_type})`
      );

      // Fetch jobs based on ATS type
      let normalizedJobs: NormalizedAtsJob[] = [];

      switch (atsCompany.ats_type) {
        case "greenhouse":
          normalizedJobs = await fetchGreenhouseJobs(atsCompany.base_url);
          break;
        case "lever":
          normalizedJobs = await fetchLeverJobs(atsCompany.base_url);
          break;
        case "workable":
          normalizedJobs = await fetchWorkableJobs(atsCompany.base_url);
          break;
        case "ashby":
          normalizedJobs = await fetchAshbyJobs(atsCompany.base_url);
          break;
        case "jobicy":
          // Jobicy is handled globally, skip per-company processing
          console.log("  ⏭️  Skipping Jobicy (handled globally)");
          continue;
        default:
          console.warn(`  ⚠️  Unknown ATS type: ${atsCompany.ats_type}`);
          continue;
      }

      // Set company_name from ats_companies (except Jobicy which has it in the job)
      if (atsCompany.ats_type !== "jobicy") {
        normalizedJobs = normalizedJobs.map((job) => ({
          ...job,
          company_name: atsCompany.company_name,
        }));
      }

      console.log(`  📊 Fetched ${normalizedJobs.length} jobs`);

      if (normalizedJobs.length === 0) {
        console.log("  ✅ No jobs to process");
        const processedThisCompany = inserted + updated + skipped;
        await updateAtsCompanyLastSync({
          atsCompanyId: atsCompany.id,
          jobsProcessed: processedThisCompany,
          errorMessage: null,
          supabase,
        });
        continue;
      }

      // Apply both per-company and global limit
      const allowedForCompany = Math.min(
        MAX_JOBS_PER_COMPANY,
        remaining,
        normalizedJobs.length
      );

      const jobsToProcess = normalizedJobs.slice(0, allowedForCompany);
      console.log(
        `📊 ${atsCompany.company_name}: fetched ${normalizedJobs.length} jobs, processing ${jobsToProcess.length} this run (MAX_PER_COMPANY=${MAX_JOBS_PER_COMPANY}, MAX_TOTAL=${MAX_TOTAL_JOBS_PER_RUN}, remaining=${remaining})`
      );

      totalFetched += normalizedJobs.length;

      // Ensure company exists and get company record
      const supabaseCompany = await ensureSupabaseCompanyForAtsCompany(
        atsCompany,
        supabase
      );

      if (!supabaseCompany) {
        console.error(
          `  ❌ Failed to ensure company for ${atsCompany.company_name}, skipping jobs`
        );
        errorMessage = `Failed to ensure company for ${atsCompany.company_name}`;
        const processedThisCompany = inserted + updated + skipped;
        await updateAtsCompanyLastSync({
          atsCompanyId: atsCompany.id,
          jobsProcessed: processedThisCompany,
          errorMessage,
          supabase,
        });
        continue;
      }

      const companyId = supabaseCompany.id;

      // For Ashby jobs, fetch company.ats_key to store in jobs.ats_key
      let companyAtsKey: string | null = null;
      if (atsCompany.ats_type === "ashby") {
        const { data: companyData } = await supabase
          .from("companies")
          .select("ats_key")
          .eq("id", companyId)
          .single();
        companyAtsKey = companyData?.ats_key || null;
      }

      // Upsert jobs
      for (const job of jobsToProcess) {
        try {
          // Generate slug and checksum
          const slug = buildJobSlug({
            title: job.title,
            company: job.company_name,
            location: job.location,
          });

          if (!slug) {
            console.warn(`  ⚠️  Skipping job (empty slug): ${job.title}`);
            skipped++;
            continue;
          }

          const checksum = makeJobChecksum({
            title: job.title,
            company: job.company_name,
            applyUrl: job.source_url,
          });

          const companySlug = generateCompanySlug(job.company_name);

          // Infer categories from job title
          const rawTitle = job.title || "";

          const inferredCategories = inferJobCategoriesFromTitle(rawTitle);
          const categories =
            inferredCategories.length > 0 ? inferredCategories : null;

          // Log category inference
          console.log("[ATS] inferred categories:", rawTitle, "=>", categories);

          // Build job payload
          const jobPayload: any = {
            title: job.title,
            company: job.company_name,
            company_id: companyId,
            location: job.location || "Remote",
            remote_type: job.remote_policy || null,
            employment_type: job.employment_type || null,
            salary: null,
            source: job.source,
            source_url: atsCompany.base_url,
            apply_url: job.source_url,
            posted_at: job.posted_at?.toISOString() || new Date().toISOString(),
            source_posted_at: job.posted_at?.toISOString() || null,
            scraped_at: new Date().toISOString(),
            checksum,
            updated_at: new Date().toISOString(),
            slug,
            description: job.description_text,
            description_html: job.description_html || null,
            company_slug: companySlug,
            is_ats: true,
            categories,
          };

          // Add source_job_id if available
          if (job.source_job_id) {
            jobPayload.source_job_id = job.source_job_id;
          }

          // Add ats_key for Ashby jobs (store company.ats_key in jobs.ats_key)
          if (atsCompany.ats_type === "ashby" && companyAtsKey) {
            jobPayload.ats_key = companyAtsKey;
          }

          // Check for existing job by (source, source_job_id) if available
          let existingJobId: string | null = null;
          if (job.source_job_id) {
            const { data: existing } = await supabase
              .from("jobs")
              .select("id")
              .eq("source", job.source)
              .eq("source_job_id", job.source_job_id)
              .maybeSingle();

            if (existing) {
              existingJobId = existing.id;
            }
          }

          // If not found by source_job_id, check by checksum
          if (!existingJobId) {
            const { data: existingByChecksum } = await supabase
              .from("jobs")
              .select("id")
              .eq("checksum", checksum)
              .maybeSingle();

            if (existingByChecksum) {
              existingJobId = existingByChecksum.id;
            }
          }

          if (existingJobId) {
            // Update existing job
            const { error: updateError } = await supabase
              .from("jobs")
              .update({
                ...jobPayload,
                updated_at: new Date().toISOString(),
              })
              .eq("id", existingJobId);

            if (updateError) {
              throw updateError;
            }
            updated++;
          } else {
            // Insert new job
            const { error: insertError } = await supabase
              .from("jobs")
              .insert({
                ...jobPayload,
                created_at: new Date().toISOString(),
              });

            if (insertError) {
              // If conflict (shouldn't happen with our checks, but handle gracefully)
              if (insertError.code === "23505") {
                duplicateKeyErrors++;
                skipped++;
              } else {
                throw insertError;
              }
            } else {
              inserted++;
            }
          }

          // Rate limiting: small delay between jobs
          await sleep(200);
        } catch (error) {
          const errorMessage = error instanceof Error ? error.message : String(error);
          const errorCode = (error as any)?.code;
          
          // Check if this is a duplicate key error (23505)
          if (errorCode === "23505" || errorMessage.includes("duplicate key") || errorMessage.includes("23505")) {
            duplicateKeyErrors++;
            skipped++; // Count as skipped since it's non-fatal
            console.warn(
              `  ⚠️  Duplicate key error for job "${job.title}": ${errorMessage}`
            );
          } else {
            console.error(
              `  ❌ Error processing job "${job.title}":`,
              errorMessage
            );
            totalErrors++;
          }
        }
      }

      // Log per-company results with format matching legacy sync-ashby.ts for Ashby
      if (atsCompany.ats_type === "ashby") {
        console.log(`[ATS:${atsCompany.ats_type}] ${atsCompany.company_name} — inserted=${inserted} updated=${updated} skipped=${skipped}`);
      } else {
        console.log(`  ✅ Processed: ${inserted} inserted, ${updated} updated, ${skipped} skipped`);
      }

      totalInserted += inserted;
      totalUpdated += updated;
      totalSkipped += skipped;
      totalProcessedThisRun += jobsToProcess.length;

      // Update last sync metadata
      const processedThisCompany = inserted + updated + skipped;
      await updateAtsCompanyLastSync({
        atsCompanyId: atsCompany.id,
        jobsProcessed: processedThisCompany,
        errorMessage: null,
        supabase,
      });

      // Rate limiting: delay between companies
      await sleep(500);
    } catch (error) {
      console.error(
        `❌ Error processing ATS company ${atsCompany.company_name}:`,
        error instanceof Error ? error.message : error
      );
      errorMessage = error instanceof Error ? error.message : "Unknown error during ATS sync";
      totalErrors++;
      
      // Update last sync metadata with error
      const processedThisCompany = inserted + updated + skipped;
      await updateAtsCompanyLastSync({
        atsCompanyId: atsCompany.id,
        jobsProcessed: processedThisCompany,
        errorMessage,
        supabase,
      });
      // Continue to next company
    }
  }

  // Handle Jobicy globally (if configured)
  const jobicyConfig = atsCompanies.find((c) => c.ats_type === "jobicy");
  if (jobicyConfig) {
    // Check global limit before processing Jobicy
    const remaining = MAX_TOTAL_JOBS_PER_RUN - totalProcessedThisRun;
    if (remaining <= 0) {
      console.log(
        `⏹️ Reached global ATS limit (MAX_TOTAL=${MAX_TOTAL_JOBS_PER_RUN}), skipping Jobicy in this run.`
      );
    } else {
      try {
        console.log(`\n🌐 Processing Jobicy (global source)...`);
        const jobicyJobs = await fetchJobicyJobs(jobicyConfig.base_url);
        console.log(`  📊 Fetched ${jobicyJobs.length} jobs`);

        if (jobicyJobs.length > 0) {
          totalFetched += jobicyJobs.length;

          // Apply global limit to Jobicy jobs
          const allowedForJobicy = Math.min(remaining, jobicyJobs.length);
          const jobicyJobsToProcess = jobicyJobs.slice(0, allowedForJobicy);
          
          console.log(
            `📊 Jobicy: fetched ${jobicyJobs.length} jobs, processing ${jobicyJobsToProcess.length} this run (MAX_TOTAL=${MAX_TOTAL_JOBS_PER_RUN}, remaining=${remaining})`
          );

          let inserted = 0;
          let updated = 0;
          let skipped = 0;

          for (const job of jobicyJobsToProcess) {
            try {
              const slug = buildJobSlug({
                title: job.title,
                company: job.company_name,
                location: job.location,
              });

              if (!slug) {
                skipped++;
                continue;
              }

              const checksum = makeJobChecksum({
                title: job.title,
                company: job.company_name,
                applyUrl: job.source_url,
              });

              const companySlug = generateCompanySlug(job.company_name);

              // For Jobicy, we need to find or create company by name
              // First try to find existing company
              const { data: existingCompany } = await supabase
                .from("companies")
                .select("id, name")
                .ilike("name", job.company_name)
                .limit(1)
                .maybeSingle();

              let companyId: string | null = null;
              if (existingCompany) {
                companyId = existingCompany.id;
              } else {
                // Create new company if not found
                const { data: newCompany, error: insertError } = await supabase
                  .from("companies")
                  .insert({
                    name: job.company_name,
                    slug: companySlug,
                    created_at: new Date().toISOString(),
                    updated_at: new Date().toISOString(),
                  })
                  .select("id, name")
                  .single();

                if (!insertError && newCompany) {
                  companyId = newCompany.id;
                }
              }

              const jobPayload: any = {
                title: job.title,
                company: job.company_name,
                company_id: companyId,
                location: job.location || "Remote",
                remote_type: job.remote_policy || null,
                employment_type: job.employment_type || null,
                salary: null,
                source: "jobicy",
                source_url: jobicyConfig.base_url,
                apply_url: job.source_url,
                posted_at: job.posted_at?.toISOString() || new Date().toISOString(),
                source_posted_at: job.posted_at?.toISOString() || null,
                scraped_at: new Date().toISOString(),
                checksum,
                updated_at: new Date().toISOString(),
                slug,
                description: job.description_text,
                description_html: job.description_html || null,
                company_slug: companySlug,
                is_ats: true,
                source_job_id: job.source_job_id,
              };

              // Check for existing job by (source, source_job_id)
              let existingJobId: string | null = null;
              const { data: existing } = await supabase
                .from("jobs")
                .select("id")
                .eq("source", "jobicy")
                .eq("source_job_id", job.source_job_id)
                .maybeSingle();

              if (existing) {
                existingJobId = existing.id;
              }

              // If not found by source_job_id, check by checksum
              if (!existingJobId) {
                const { data: existingByChecksum } = await supabase
                  .from("jobs")
                  .select("id")
                  .eq("checksum", checksum)
                  .maybeSingle();

                if (existingByChecksum) {
                  existingJobId = existingByChecksum.id;
                }
              }

              if (existingJobId) {
                const { error: updateError } = await supabase
                  .from("jobs")
                  .update({
                    ...jobPayload,
                    updated_at: new Date().toISOString(),
                  })
                  .eq("id", existingJobId);

                if (updateError) throw updateError;
                updated++;
              } else {
                const { error: insertError } = await supabase
                  .from("jobs")
                  .insert({
                    ...jobPayload,
                    created_at: new Date().toISOString(),
                  });

                if (insertError) {
                  if (insertError.code === "23505") {
                    duplicateKeyErrors++;
                    skipped++;
                  } else {
                    throw insertError;
                  }
                } else {
                  inserted++;
                }
              }

              await sleep(200);
            } catch (error) {
              const errorMessage = error instanceof Error ? error.message : String(error);
              const errorCode = (error as any)?.code;
              
              // Check if this is a duplicate key error (23505)
              if (errorCode === "23505" || errorMessage.includes("duplicate key") || errorMessage.includes("23505")) {
                duplicateKeyErrors++;
                skipped++; // Count as skipped since it's non-fatal
                console.warn(
                  `  ⚠️  Duplicate key error for Jobicy job "${job.title}": ${errorMessage}`
                );
              } else {
                console.error(
                  `  ❌ Error processing Jobicy job "${job.title}":`,
                  errorMessage
                );
                totalErrors++;
              }
            }
          }

        console.log(`  ✅ Processed: ${inserted} inserted, ${updated} updated, ${skipped} skipped`);
        totalInserted += inserted;
        totalUpdated += updated;
        totalSkipped += skipped;
        totalProcessedThisRun += jobicyJobsToProcess.length;
      }
    } catch (error) {
      console.error(`❌ Error processing Jobicy:`, error instanceof Error ? error.message : error);
      totalErrors++;
    }
    }
  }

  // Summary
  console.log("\n" + "=".repeat(50));
  console.log("✨ ATS Sync Complete!");
  console.log(`   📊 Total fetched: ${totalFetched}`);
  console.log(`   ✅ Inserted: ${totalInserted}`);
  console.log(`   🔄 Updated: ${totalUpdated}`);
  console.log(`   ⏭️  Skipped: ${totalSkipped}`);
  console.log(`   📈 Total ATS jobs processed this run: ${totalProcessedThisRun} (MAX_TOTAL=${MAX_TOTAL_JOBS_PER_RUN})`);
  if (duplicateKeyErrors > 0) {
    console.log(`   ⚠️  Duplicate key errors (non-fatal): ${duplicateKeyErrors}`);
  }
  if (totalErrors > 0) {
    console.log(`   ❌ Row-level failures: ${totalErrors}`);
  }
  console.log("=".repeat(50));

  // NOTE:
  // Job status is computed based on failure ratio:
  // - error : job crashed OR >20% rows failed
  // - warning : job completed but some rows failed (0% < ratio <= 20%)
  // - success : job completed with 0 failed rows
  //
  // Job-level crashes are handled in the outer catch block (lines 1469-1481)
  // and will set status to "error" before this code runs.
  let status: "success" | "warning" | "error";
  const failureRatio = totalProcessedThisRun > 0 ? totalErrors / totalProcessedThisRun : 0;
  
  if (failureRatio > 0.2) {
    // More than 20% rows failed => this is severe, mark as error
    status = "error";
  } else if (totalErrors > 0) {
    // Some rows failed but ratio is acceptable (0% < ratio <= 20%)
    status = "warning";
  } else {
    // No row failures at all
    status = "success";
  }

  // Send Discord log
  await sendCronDiscordLog({
    job: "sync-ats",
    status,
    stats: {
      fetched: totalFetched,
      processed: totalProcessedThisRun,
      inserted: totalInserted,
      updated: totalUpdated,
      skipped: totalSkipped,
      failed: totalErrors,
      duplicateKeyErrors: duplicateKeyErrors > 0 ? duplicateKeyErrors : undefined,
      maxTotal: MAX_TOTAL_JOBS_PER_RUN,
    },
  });

  // Ping Google sitemap (production only)
  if (process.env.NODE_ENV === "production") {
    try {
      const res = await fetch(
        "https://www.google.com/ping?sitemap=https://workanywhere.pro/sitemap.xml"
      );
      if (!res.ok) {
        console.error("Failed to ping Google sitemap:", res.status);
      } else {
        console.log("✅ Pinged Google sitemap after ATS sync");
      }
    } catch (err) {
      console.error("Error pinging Google sitemap:", err);
    }
  }
}

if (require.main === module) {
  runSyncAts()
    .then(() => {
      console.log("\n✅ sync-ats.ts finished");
      process.exit(0);
    })
    .catch(async (err) => {
      const errorMsg = err instanceof Error ? err.message : String(err);
      console.error("\n❌ sync-ats.ts failed:", errorMsg);

      // Send Discord log for fatal error
      await sendCronDiscordLog({
        job: "sync-ats",
        status: "error",
        note: errorMsg,
      });

      process.exit(1);
    });
}

