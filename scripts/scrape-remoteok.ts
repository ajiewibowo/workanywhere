import * as dotenv from "dotenv";
dotenv.config({ path: ".env.local" });
import axios from "axios";
import { createClient } from "@supabase/supabase-js";
import { makeJobChecksum } from "../lib/hash";
import { buildJobSlug, makeSlug } from "../lib/slug";
import { cleanDescription } from "../lib/text";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;

if (!supabaseUrl || !serviceKey) {
  console.error("❌ Missing required environment variables for Supabase:");
  if (!supabaseUrl) console.error("   - NEXT_PUBLIC_SUPABASE_URL");
  if (!serviceKey) console.error("   - SUPABASE_SERVICE_ROLE_KEY");
  process.exit(1);
}

const supabase = createClient(supabaseUrl, serviceKey, {
  auth: { persistSession: false },
});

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

async function scrapeRemoteOK() {
  console.log("🔍 Scraping RemoteOK remote jobs...");

  let res;
  try {
    res = await axios.get(REMOTEOK_API, {
      headers: {
        "User-Agent":
          "Mozilla/5.0 (compatible; WorkAnywhereScraper/1.0; +https://workanywhere.pro)",
        Accept: "application/json",
      },
    });
  } catch (err: any) {
    console.error("❌ Network error fetching RemoteOK API:", err.message);
    process.exit(1);
  }

  const data = res.data;

  if (!Array.isArray(data)) {
    console.error("❌ Unexpected RemoteOK API response format (expected array).");
    process.exit(1);
  }

  // RemoteOK API typically returns an array where the first element
  // is metadata, and the remaining elements are job objects.
  const jobsRaw = data.filter(
    (job: any) => job && job.slug && job.position
  ) as RemoteOKJob[];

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

    const slug = buildJobSlug({ title, company, location });
    if (!slug) continue;

    // Generate company slug
    const companySlug = makeSlug(company || "Unknown Company");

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
    if (rawLogoUrl && typeof rawLogoUrl === 'string') {
      const trimmedLogo = rawLogoUrl.trim();
      if (trimmedLogo && (trimmedLogo.startsWith('http://') || trimmedLogo.startsWith('https://'))) {
        companyLogo = trimmedLogo;
      }
    }

    normalized.push({
      slug,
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

  console.log(`📝 Normalized ${normalized.length} RemoteOK jobs`);

  let successCount = 0;
  let errorCount = 0;

  for (const job of normalized) {
    const { error } = await supabase.from("jobs").upsert(
      {
        ...job,
        created_at: new Date().toISOString(),
      },
      { onConflict: "checksum" }
    );

    if (error) {
      console.error(
        `❌ Error upserting RemoteOK job: ${job.title} - ${error.message}`
      );
      errorCount++;
    } else {
      successCount++;
    }
  }

  console.log(
    `✅ Finished RemoteOK scraping. ${normalized.length} processed, ${successCount} upserted.`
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
}

scrapeRemoteOK().catch((err) => {
  console.error("❌ Unexpected error in RemoteOK scraper:", err);
  process.exit(1);
});

