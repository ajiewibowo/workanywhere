import * as dotenv from "dotenv";
dotenv.config({ path: ".env.local" });
import Parser from "rss-parser";
import { createClient } from "@supabase/supabase-js";
import { makeJobChecksum } from "../lib/hash";
import { cleanDescription } from "../lib/text";
import { ensureCompanyForJob } from "../lib/companies/ensureCompanyForJob";
import { upsertJobWithSlugFallback } from "../lib/upsertJobWithSlugFallback";
import { generateCompanySlug } from "../lib/generateCompanySlug";

type HimalayasRSSItem = {
  title?: string;
  link?: string;
  pubDate?: string;
  description?: string;
  category?: string | string[];
  ["himalayasJobs:companyName"]?: string;
  ["himalayasJobs:companyLogo"]?: string;
  ["himalayasJobs:locationRestriction"]?: string | string[];
  ["himalayasJobs:timezoneRestriction"]?: string | string[];
  ["himalayasJobs:expiryDate"]?: string;
  content?: string;
  ["content:encoded"]?: string;
};

export async function syncHimalayas(): Promise<void> {
  console.log("⏳ Fetching Himalayas RSS feed...");

  // Validate environment variables
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl || !serviceKey) {
    const missing = [];
    if (!supabaseUrl) missing.push("NEXT_PUBLIC_SUPABASE_URL");
    if (!serviceKey) missing.push("SUPABASE_SERVICE_ROLE_KEY");
    throw new Error(`Missing required environment variables: ${missing.join(", ")}`);
  }

  // Initialize Supabase client with service role key
  const supabase = createClient(supabaseUrl, serviceKey, {
    auth: { persistSession: false },
  });

  try {
    const parser = new Parser<HimalayasRSSItem>({
      customFields: {
        item: [
          "himalayasJobs:companyName",
          "himalayasJobs:companyLogo",
          "himalayasJobs:locationRestriction",
          "himalayasJobs:timezoneRestriction",
          "himalayasJobs:expiryDate",
        ],
      },
    });

    const feed = await parser.parseURL("https://himalayas.app/jobs/rss");

    console.log(`📊 Found ${feed.items.length} Himalayas jobs in RSS`);

    if (feed.items.length === 0) {
      console.log("⚠️  No jobs found in RSS feed");
      return;
    }

    const jobs: any[] = [];
    const scrapedAt = new Date().toISOString();

    for (const item of feed.items) {
      const title = (item.title ?? "").trim();
      const applyUrl = (item.link ?? "").trim();

      if (!title || !applyUrl) {
        console.warn(`⚠️  Skipping job (missing title or url): ${title || "N/A"}`);
        continue;
      }

      const companyName =
        (item["himalayasJobs:companyName"] ?? "").toString().trim() || "Unknown Company";

      // Category bisa array/string -> normalisasi ke string
      const categories = Array.isArray(item.category)
        ? item.category
        : item.category
        ? [item.category]
        : [];
      const primaryCategory = categories[0] ?? null;

      const locationRestriction = item["himalayasJobs:locationRestriction"];
      const location =
        Array.isArray(locationRestriction)
          ? locationRestriction.join(", ")
          : locationRestriction ?? "Remote";

      // Derive remote_type from location
      let remoteType: string | null = null;
      const locationLower = location.toLowerCase();
      if (locationLower.includes("anywhere") || locationLower.includes("worldwide")) {
        remoteType = "global";
      } else {
        remoteType = location;
      }

      // Parse publication date
      let postedAt: string;
      if (item.pubDate) {
        const pubDate = new Date(item.pubDate);
        if (isNaN(pubDate.getTime())) {
          postedAt = new Date().toISOString();
        } else {
          postedAt = pubDate.toISOString();
        }
      } else {
        postedAt = new Date().toISOString();
      }

      // Parse expiry date
      const expiresAtRaw = item["himalayasJobs:expiryDate"];
      const expiresAt = expiresAtRaw ? new Date(expiresAtRaw) : null;

      // Generate checksum
      const checksum = makeJobChecksum({
        title,
        company: companyName,
        applyUrl,
      });

      // Generate company slug using unified function
      const companySlug = generateCompanySlug(companyName);

      // Extract and validate company logo URL
      let companyLogo: string | null = null;
      const rawLogoUrl = item["himalayasJobs:companyLogo"];
      if (rawLogoUrl && typeof rawLogoUrl === "string") {
        const trimmedLogo = rawLogoUrl.trim();
        if (
          trimmedLogo &&
          (trimmedLogo.startsWith("http://") || trimmedLogo.startsWith("https://"))
        ) {
          companyLogo = trimmedLogo;
        }
      }

      // Extract description - prioritize content (full HTML), then content:encoded, then description
      const rawDescriptionHtml =
        (item as any).content ||
        (item as any)["content:encoded"] ||
        item.description ||
        "";
      const description = cleanDescription(
        rawDescriptionHtml ? rawDescriptionHtml.replace(/<[^>]+>/g, "").trim() : ""
      );

      // Tags: extract from categories (skip primary category)
      const tags: string[] = categories.slice(1);

      jobs.push({
        title,
        company: companyName,
        location,
        remote_type: remoteType,
        employment_type: null, // Himalayas RSS doesn't provide this
        salary: null, // Himalayas RSS doesn't provide this
        source: "himalayas",
        source_url: "https://himalayas.app/jobs",
        source_job_id: applyUrl, // Use apply URL as job ID
        apply_url: applyUrl,
        posted_at: postedAt,
        scraped_at: scrapedAt,
        checksum,
        updated_at: new Date().toISOString(),
        description,
        category: primaryCategory,
        tags,
        company_slug: companySlug,
        company_logo: companyLogo,
      });
    }

    console.log(`📝 Normalized ${jobs.length} Himalayas jobs`);

    if (jobs.length === 0) {
      console.log("ℹ️ No valid Himalayas jobs to upsert.");
      return;
    }

    // Upsert jobs to Supabase
    let upsertedCount = 0;
    let errorCount = 0;

    for (const job of jobs) {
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

        upsertedCount++;
      } catch (error) {
        const errorMsg = error instanceof Error ? error.message : String(error);
        console.error(`❌ Error upserting job: ${job.title} - ${errorMsg}`);
        errorCount++;
      }
    }

    console.log(
      `✅ Finished. ${jobs.length} jobs processed, ${upsertedCount} jobs upserted.`
    );
    if (errorCount > 0) {
      console.log(`⚠️  ${errorCount} jobs failed to upsert.`);
    }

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
  } catch (error) {
    console.error("❌ Unexpected error:", error);
    throw error instanceof Error ? error : new Error(String(error));
  }
}

if (require.main === module) {
  syncHimalayas()
    .then(() => {
      console.log("✅ sync-himalayas.ts finished");
      process.exit(0);
    })
    .catch((err) => {
      console.error("❌ sync-himalayas.ts failed:", err);
      process.exit(1);
    });
}

