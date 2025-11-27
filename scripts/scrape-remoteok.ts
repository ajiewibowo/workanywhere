import * as dotenv from "dotenv";
dotenv.config({ path: ".env.local" });
import axios from "axios";
import { createClient } from "@supabase/supabase-js";
import { makeJobChecksum } from "../lib/hash";
import { cleanDescription } from "../lib/text";
import { sendCronDiscordLog } from "../lib/discord/cronLog";
import { ensureCompanyForJob } from "../lib/companies/ensureCompanyForJob";
import { upsertJobWithSlugFallback } from "../lib/upsertJobWithSlugFallback";
import { generateCompanySlug } from "../lib/generateCompanySlug";

// Supabase client will be initialized in runScrapeRemoteok()

// RemoteOK API endpoint
const REMOTEOK_API = "https://remoteok.com/api";

interface RemoteOKJob {
  slug?: string;
  position?: string;
  company?: string;
  location?: string;
  job_type?: string;
  type?: string;
  salary?: string;
  category?: string;
  tags?: string[];
  url?: string;
  date?: string;
  posted?: string;
  created_at?: string;
  description?: string;
  logo?: string;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return Promise.race<T>([
    promise,
    new Promise<T>((_, reject) =>
      setTimeout(() => reject(new Error(`Timeout after ${ms}ms`)), ms)
    ),
  ]);
}

async function fetchRemoteOkJobsOnce(): Promise<RemoteOKJob[]> {
  const res = await axios.get(REMOTEOK_API, {
    headers: {
      "User-Agent": "WorkAnywhereBot/1.0 (https://www.workanywhere.pro)",
      Accept: "application/json",
      "Cache-Control": "no-cache",
    },
    timeout: 25000, // 25 second timeout
    validateStatus: (status) => status < 500, // Don't throw on 4xx, only 5xx
  });

  // Handle 4xx responses gracefully
  if (res.status >= 400 && res.status < 500) {
    throw new Error(
      `RemoteOK API returned ${res.status}: ${res.statusText || "Client error"}`
    );
  }

  const data = res.data;

  if (!Array.isArray(data)) {
    throw new Error("RemoteOK: invalid response, expected array");
  }

  // RemoteOK API typically returns an array where the first element
  // is metadata, and the remaining elements are job objects.
  const jobsRaw = data.filter(
    (job: any) => job && job.slug && job.position
  ) as RemoteOKJob[];

  return jobsRaw;
}

async function fetchRemoteOkJobsWithRetry(maxRetries = 2): Promise<RemoteOKJob[]> {
  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      console.log(`⏳ RemoteOK attempt ${attempt}/${maxRetries}`);
      const jobs = await fetchRemoteOkJobsOnce();
      return jobs;
    } catch (err: any) {
      const errorMessage = err?.message || String(err);
      console.error(`❌ RemoteOK attempt ${attempt} failed:`, errorMessage);

      if (attempt === maxRetries) {
        throw err;
      }

      // Wait 3 seconds before retry
      await sleep(3000);
    }
  }

  throw new Error("RemoteOK: retry logic failed unexpectedly");
}

export async function runScrapeRemoteok(): Promise<void> {
  console.log("🔍 Scraping RemoteOK remote jobs...");

  // Validate environment variables
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl || !serviceKey) {
    const missing = [];
    if (!supabaseUrl) missing.push('NEXT_PUBLIC_SUPABASE_URL');
    if (!serviceKey) missing.push('SUPABASE_SERVICE_ROLE_KEY');
    console.error("⚠️ RemoteOK scraper failed: Missing required environment variables:", missing.join(', '));
    return; // Jangan throw — biar cron pipeline tetap lanjut
  }

  const supabase = createClient(supabaseUrl, serviceKey, {
    auth: { persistSession: false },
  });

  try {
    // Timeout dinaikkan dari 30s ke 90s
    const jobsRaw = await withTimeout(fetchRemoteOkJobsWithRetry(), 90000);

    if (!jobsRaw.length) {
      console.warn("⚠️ RemoteOK: no valid jobs found after filtering, skipping upsert");
      // Send Discord log for empty result
      await sendCronDiscordLog({
        job: "scrape-remoteok",
        status: "success",
        stats: {
          fetched: 0,
          processed: 0,
          upserted: 0,
        },
        note: "No valid jobs found after filtering",
      });
      return;
    }

    console.log(`📊 Fetched ${jobsRaw.length} potential jobs from RemoteOK API`);

    const normalized: any[] = [];

    for (const job of jobsRaw) {
      const title: string = job.position!;
      const company: string | null = job.company ?? null;
      const location: string | null = job.location ?? null;
      const employmentType: string | null = job.job_type ?? job.type ?? null;
      const salary: string | null = job.salary ?? null;
      const category: string | null = job.category ?? null;
      const tags: string[] = Array.isArray(job.tags) ? job.tags : [];

      const applyUrl: string | null = job.url ?? null;

      if (!title || !applyUrl) {
        continue;
      }

      // Generate company slug using unified function
      const companySlug = generateCompanySlug(company || "Unknown Company");

      // RemoteOK may have date fields like "date", "posted", or "created_at"
      let posted_at: string | null = null;
      const rawDate: string | undefined =
        job.date ?? job.posted ?? job.created_at;

      if (rawDate) {
        const d = new Date(rawDate);
        if (!isNaN(d.getTime())) {
          posted_at = d.toISOString();
        }
      }

      const remote_type =
        location && /anywhere|worldwide|global/i.test(location)
          ? "global"
          : null;

      // description may be in "description", which can contain HTML
      const rawDescription: string = job.description ?? "";
      const description = cleanDescription(
        rawDescription ? rawDescription.replace(/<[^>]+>/g, "").trim() : ""
      );

      const checksum = makeJobChecksum({
        title,
        company: company || "Unknown Company",
        applyUrl,
      });

      // Extract and validate company logo URL
      let companyLogo: string | null = null;
      const rawLogoUrl = job.logo;
      if (rawLogoUrl && typeof rawLogoUrl === "string") {
        const trimmedLogo = rawLogoUrl.trim();
        if (
          trimmedLogo &&
          (trimmedLogo.startsWith("http://") ||
            trimmedLogo.startsWith("https://"))
        ) {
          companyLogo = trimmedLogo;
        }
      }

      normalized.push({
        title,
        company: company || "Unknown Company",
        location,
        remote_type,
        employment_type: employmentType,
        salary,
        category,
        tags,
        source: "remoteok",
        source_url: "https://remoteok.com",
        source_job_id: job.slug || "",
        apply_url: applyUrl,
        posted_at: posted_at || new Date().toISOString(),
        scraped_at: new Date().toISOString(),
        checksum,
        description,
        updated_at: new Date().toISOString(),
        company_slug: companySlug,
        company_logo: companyLogo,
      });
    }

    if (!normalized.length) {
      console.warn("⚠️ RemoteOK: no valid jobs found after normalization, exiting gracefully");
      return;
    }

    console.log(`📝 Normalized ${normalized.length} RemoteOK jobs`);

    let successCount = 0;
    let errorCount = 0;

    for (const job of normalized) {
      try {
        // Ensure company exists and get company_id
        const { company_id } = await ensureCompanyForJob(supabase, {
          company: job.company,
          company_slug: job.company_slug,
          company_logo: job.company_logo,
          source: job.source,
        });

        // Use the new slug fallback handler
        await upsertJobWithSlugFallback(supabase, {
          title: job.title,
          company: job.company,
          company_id,
          location: job.location,
          remote_type: job.remote_type,
          employment_type: job.employment_type,
          salary: job.salary,
          source: job.source,
          source_url: job.source_url,
          source_job_id: job.source_job_id,
          apply_url: job.apply_url,
          posted_at: job.posted_at,
          scraped_at: job.scraped_at,
          checksum: job.checksum,
          updated_at: job.updated_at,
          description: job.description,
          category: job.category,
          tags: job.tags,
          company_slug: job.company_slug,
          company_logo: job.company_logo,
        });

        successCount++;
      } catch (error) {
        const errorMsg = error instanceof Error ? error.message : String(error);
        console.error(
          `❌ Error upserting RemoteOK job: ${job.title} - ${errorMsg}`
        );
        errorCount++;
      }
    }

    console.log(
      `✅ RemoteOK: processed ${normalized.length} jobs, ${successCount} upserted`
    );
    if (errorCount > 0) {
      console.log(`⚠️  ${errorCount} jobs failed to upsert.`);
    }

    // Determine status based on errors
    const status: "success" | "warning" = errorCount === 0 ? "success" : "warning";

    // Send Discord log
    await sendCronDiscordLog({
      job: "scrape-remoteok",
      status,
      stats: {
        fetched: jobsRaw.length,
        processed: normalized.length,
        upserted: successCount,
        failed: errorCount,
      },
    });

    // Ping Google sitemap (production only, once per run)
    if (process.env.NODE_ENV === "production") {
      try {
        const res = await fetch(
          "https://www.google.com/ping?sitemap=https://workanywhere.pro/sitemap.xml"
        );
        if (!res.ok) {
          console.error("Failed to ping Google sitemap:", res.status);
        } else {
          console.log("✅ Pinged Google sitemap after job sync");
        }
      } catch (err) {
        console.error("Error pinging Google sitemap:", err);
      }
    }

    console.log(`✅ Finished. ${normalized.length} jobs processed.`);
  } catch (err) {
    const errorMsg = err instanceof Error ? err.message : String(err);
    console.error("⚠️ RemoteOK scraper failed:", errorMsg);

    // Send Discord log for error
    await sendCronDiscordLog({
      job: "scrape-remoteok",
      status: "error",
      note: errorMsg,
    });

    // Jangan throw — biar cron pipeline tetap lanjut
  }
}

if (require.main === module) {
  runScrapeRemoteok()
    .then(() => {
      process.exit(0);
    })
    .catch((err) => {
      console.error("💥 Fatal error:", err);
      process.exit(1);
    });
}

