import * as dotenv from "dotenv";
dotenv.config({ path: ".env.local" });
import Parser from "rss-parser";
import { createClient } from "@supabase/supabase-js";
import { makeJobChecksum } from "../lib/hash";
import { cleanDescription } from "../lib/text";
import { sendCronDiscordLog } from "../lib/discord/cronLog";
import { ensureCompanyForJob } from "../lib/companies/ensureCompanyForJob";
import { upsertJobWithSlugFallback } from "../lib/upsertJobWithSlugFallback";
import { generateCompanySlug } from "../lib/generateCompanySlug";

type WwrRSSItem = {
  title?: string;
  link?: string;
  pubDate?: string;
  description?: string;
  content?: string;
  ["content:encoded"]?: string;
  category?: string | string[];
};

/**
 * Parse WWR title format: "Company: Job Title" (primary) or "Company – Job Title" (fallback)
 * Returns { company, jobTitle }
 */
function parseWwrTitle(rawTitle: string): { company: string | null; jobTitle: string } {
  const title = (rawTitle || "").trim();

  if (!title) {
    return { company: null, jobTitle: "" };
  }

  // 1. Try split by ":" first (WWR default)
  const colonIndex = title.indexOf(":");
  if (colonIndex > 0 && colonIndex < title.length - 1) {
    const left = title.slice(0, colonIndex).trim();
    const right = title.slice(colonIndex + 1).trim();
    if (left && right) {
      return { company: left, jobTitle: right };
    }
  }

  // 2. Fallback: split by dash variants (" - ", " – ", " — ")
  const dashMatch = title.match(/\s[-–—]\s/);
  if (dashMatch) {
    const parts = title.split(dashMatch[0]);
    if (parts.length >= 2) {
      const left = parts[0].trim();
      const right = parts.slice(1).join(dashMatch[0]).trim();
      if (left && right) {
        return { company: left, jobTitle: right };
      }
    }
  }

  // 3. Last resort: unknown company, keep full string as job title
  return { company: null, jobTitle: title };
}

export async function scrapeWWR(): Promise<void> {
  console.log("🔍 Scraping We Work Remotely (WWR) remote jobs...");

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
    // Initialize RSS parser
    const parser = new Parser<WwrRSSItem>({
      customFields: {
        item: ["content:encoded"],
      },
    });

    // Fetch RSS feed
    const feedUrl = "https://weworkremotely.com/remote-jobs.rss";
    console.log(`📡 Fetching RSS feed from ${feedUrl}`);
    const feed = await parser.parseURL(feedUrl);

    if (!feed.items || !Array.isArray(feed.items)) {
      throw new Error("Invalid RSS feed: expected items array");
    }

    console.log(`📊 Fetched ${feed.items.length} items from WWR RSS feed`);

    if (feed.items.length === 0) {
      console.log("⚠️  No jobs found in RSS feed");
      // Send Discord log for empty result
      await sendCronDiscordLog({
        job: "scrape-wwr",
        status: "success",
        stats: {
          fetched: 0,
          processed: 0,
          upserted: 0,
        },
        note: "No jobs found in RSS feed",
      });
      return;
    }

    // Normalize and map jobs
    const jobsToUpsert: any[] = [];
    const scrapedAt = new Date().toISOString();

    for (const item of feed.items) {
      // Skip items without required fields
      if (!item.title || !item.link) {
        console.warn(`⚠️  Skipping item (missing title or link): ${JSON.stringify(item)}`);
        continue;
      }

      // Parse title to extract company and job title
      const { company: parsedCompany, jobTitle } = parseWwrTitle(item.title || "");

      const company =
        (parsedCompany && parsedCompany.trim()) ||
        null; // do NOT default to "Unknown Company" here

      const title =
        (jobTitle && jobTitle.trim()) ||
        (item.title || "").trim();

      // Extract description (prioritize content:encoded, then content, then description)
      const rawDescription =
        item["content:encoded"] || item.content || item.description || "";

      // Clean description
      const description = cleanDescription(
        rawDescription ? rawDescription.replace(/<[^>]+>/g, "").trim() : ""
      );

      // Extract link
      const link = item.link;

      // Parse published date
      let postedAt: string;
      if (item.pubDate) {
        const pubDate = new Date(item.pubDate);
        if (isNaN(pubDate.getTime())) {
          // Invalid date, use current date
          postedAt = new Date().toISOString();
        } else {
          postedAt = pubDate.toISOString();
        }
      } else {
        postedAt = new Date().toISOString();
      }

      // Normalize category
      const categories = Array.isArray(item.category)
        ? item.category
        : item.category
        ? [item.category]
        : [];

      const primaryCategory = categories[0] ?? null;

      // Try to infer location from categories (WWR often encodes location as one of the categories)
      const rawLocationFromCategory =
        categories.find((cat) =>
          /anywhere|world|europe|america|canada|usa|united states|uk|united kingdom|australia|remote|timezone|time zone/i.test(
            cat
          )
        ) ?? null;

      // Fallback: if we still don't have a location, default to "Worldwide"
      const location = (rawLocationFromCategory ?? "Worldwide").trim();

      // Generate company slug using unified function
      const companySlug = generateCompanySlug(company || "Unknown Company");

      // Generate checksum (use "Unknown Company" only for checksum generation)
      const checksum = makeJobChecksum({
        title,
        company: company || "Unknown Company",
        applyUrl: link,
      });

      // Remote type: WWR jobs are all remote, but we'll set to null for now
      // (can be enhanced later if needed)
      const remoteType: string | null = null;

      jobsToUpsert.push({
        title,
        company,
        location,
        remote_type: remoteType,
        employment_type: null,
        salary: null,
        source: "wwr",
        source_url: link,
        source_job_id: link, // WWR doesn't provide a separate job ID, use link as ID
        apply_url: link,
        posted_at: postedAt,
        scraped_at: scrapedAt,
        checksum,
        updated_at: new Date().toISOString(),
        description,
        category: primaryCategory,
        tags: [],
        company_slug: companySlug,
        company_logo: null,
      });
    }

    console.log(`📝 Normalized ${jobsToUpsert.length} jobs`);

    // Upsert jobs to Supabase
    let upsertedCount = 0;
    let errorCount = 0;

    for (const job of jobsToUpsert) {
      try {
        // Ensure company exists and get company_id
        const { company_id } = await ensureCompanyForJob(supabase, {
          company: job.company,
          company_slug: job.company_slug,
          company_logo: job.company_logo,
          source: "wwr",
        });

        // Use the new slug fallback handler
        await upsertJobWithSlugFallback(supabase, {
          title: job.title,
          company: job.company || "Unknown Company",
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
      `✅ Finished. ${jobsToUpsert.length} jobs processed, ${upsertedCount} jobs upserted.`
    );
    if (errorCount > 0) {
      console.log(`⚠️  ${errorCount} jobs failed to upsert.`);
    }

    // Determine status based on errors
    const status: "success" | "warning" = errorCount === 0 ? "success" : "warning";

    // Send Discord log
    await sendCronDiscordLog({
      job: "scrape-wwr",
      status,
      stats: {
        fetched: feed.items.length,
        processed: jobsToUpsert.length,
        upserted: upsertedCount,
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
  } catch (error) {
    const errorMsg = error instanceof Error ? error.message : String(error);
    console.error("❌ Unexpected error:", errorMsg);

    // Send Discord log for error
    await sendCronDiscordLog({
      job: "scrape-wwr",
      status: "error",
      note: errorMsg,
    });

    throw error instanceof Error ? error : new Error(errorMsg);
  }
}

if (require.main === module) {
  scrapeWWR()
    .then(() => {
      console.log("✨ Scraping completed");
      process.exit(0);
    })
    .catch((error) => {
      console.error("💥 Fatal error:", error);
      process.exit(1);
    });
}

