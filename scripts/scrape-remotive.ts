import * as dotenv from "dotenv";
dotenv.config({ path: ".env.local" });
import axios from 'axios';
import { createClient } from '@supabase/supabase-js';
import { makeJobChecksum } from '../lib/hash';
import { buildJobSlug, makeSlug } from '../lib/slug';
import { cleanDescription } from '../lib/text';
import { sendCronDiscordLog } from '../lib/discord/cronLog';
import { ensureCompanyForJob } from '../lib/companies/ensureCompanyForJob';

interface RemotiveJob {
  id: number;
  title: string;
  company_name: string;
  candidate_required_location: string;
  job_type: string;
  salary?: string;
  url: string;
  publication_date: string;
  category: string;
  description?: string;
  job_description?: string;
  tags?: string[];
  company_logo?: string;
}

interface RemotiveApiResponse {
  jobs: RemotiveJob[];
}

interface JobData {
  title: string;
  company: string;
  location: string;
  remote_type: string | null;
  employment_type: string | null;
  salary: string | null;
  source: string;
  source_url: string;
  apply_url: string;
  posted_at: string;
  scraped_at: string;
  checksum: string;
  updated_at: string;
  slug: string;
  description: string;
  category: string | null;
  tags: string[];
  company_slug: string;
  company_logo: string | null;
}

export async function runScrapeRemotive(): Promise<void> {
  console.log('🔍 Scraping Remotive remote jobs...');

  // Validate environment variables
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl || !serviceKey) {
    const missing = [];
    if (!supabaseUrl) missing.push('NEXT_PUBLIC_SUPABASE_URL');
    if (!serviceKey) missing.push('SUPABASE_SERVICE_ROLE_KEY');
    throw new Error(`Missing required environment variables: ${missing.join(', ')}`);
  }

  // Initialize Supabase client with service role key
  const supabase = createClient(supabaseUrl, serviceKey, {
    auth: { persistSession: false },
  });

  try {
    // Fetch jobs from Remotive API
    const apiUrl = 'https://remotive.com/api/remote-jobs?limit=200';
    const response = await axios.get<RemotiveApiResponse>(apiUrl, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
      },
    });

    // Validate response structure
    if (!response.data || !Array.isArray(response.data.jobs)) {
      throw new Error('Invalid API response: expected jobs array');
    }

    const remotiveJobs = response.data.jobs;
    console.log(`📊 Fetched ${remotiveJobs.length} jobs from Remotive API`);

    if (remotiveJobs.length === 0) {
      console.log('⚠️  No jobs found in API response');
      // Send Discord log for empty result
      await sendCronDiscordLog({
        job: "scrape-remotive",
        status: "success",
        stats: {
          fetched: 0,
          processed: 0,
          upserted: 0,
        },
        note: "No jobs found in API response",
      });
      return;
    }

    // Normalize and map jobs
    const jobs: JobData[] = [];
    const scrapedAt = new Date().toISOString();

    for (const job of remotiveJobs) {
      // Skip jobs without required fields
      if (!job.title || !job.url) {
        console.warn(`⚠️  Skipping job (missing title or url): ${JSON.stringify(job)}`);
        continue;
      }

      const company = job.company_name || 'Unknown Company';
      const location = job.candidate_required_location || 'Remote';
      
      // Derive remote_type from location
      let remoteType: string | null = null;
      const locationLower = location.toLowerCase();
      if (locationLower.includes('anywhere') || locationLower.includes('worldwide')) {
        remoteType = 'global';
      } else {
        remoteType = location;
      }

      // Parse publication date
      let postedAt: string;
      if (job.publication_date) {
        const pubDate = new Date(job.publication_date);
        if (isNaN(pubDate.getTime())) {
          // Invalid date, use current date
          postedAt = new Date().toISOString();
        } else {
          postedAt = pubDate.toISOString();
        }
      } else {
        postedAt = new Date().toISOString();
      }

      // Generate checksum
      const checksum = makeJobChecksum({
        title: job.title,
        company,
        applyUrl: job.url,
      });

      // Extract description, category, and tags
      const category = job.category ?? null;
      const tags: string[] = Array.isArray(job.tags) ? job.tags : [];
      const rawDescription: string = job.description ?? job.job_description ?? "";

      // Generate slug
      const slug = buildJobSlug({ title: job.title, company, location });

      // Generate company slug
      const companySlug = makeSlug(company);

      // Extract and validate company logo URL
      // Skip remotive.com URLs - let Logo Auto-Fixer handle those
      let companyLogo: string | null = null;
      const rawLogoUrl = job.company_logo;
      if (rawLogoUrl && typeof rawLogoUrl === 'string') {
        const trimmedLogo = rawLogoUrl.trim();
        if (trimmedLogo && (trimmedLogo.startsWith('http://') || trimmedLogo.startsWith('https://'))) {
          // Don't set company_logo if it's from remotive.com
          const logoLower = trimmedLogo.toLowerCase();
          if (!logoLower.includes('remotive.com')) {
            companyLogo = trimmedLogo;
          }
        }
      }

      // Skip if slug is empty (shouldn't happen with valid title, but safety check)
      if (!slug) {
        console.warn(`⚠️  Skipping job (empty slug): ${job.title}`);
        continue;
      }

      // Create plain-text description by stripping HTML tags
      const description = cleanDescription(
        rawDescription
          ? rawDescription.replace(/<[^>]+>/g, "").trim()
          : ""
      );

      jobs.push({
        title: job.title,
        company,
        location,
        remote_type: remoteType,
        employment_type: job.job_type || null,
        salary: job.salary || null,
        source: 'remotive',
        source_url: 'https://remotive.com/remote-jobs',
        apply_url: job.url,
        posted_at: postedAt,
        scraped_at: scrapedAt,
        checksum,
        updated_at: new Date().toISOString(),
        slug,
        description,
        category,
        tags,
        company_slug: companySlug,
        company_logo: companyLogo,
      });
    }

    console.log(`📝 Normalized ${jobs.length} jobs`);

    // Upsert jobs to Supabase
    let upsertedCount = 0;
    let errorCount = 0;

    for (const job of jobs) {
      // Ensure company exists and get company_id
      const { company_id } = await ensureCompanyForJob(supabase, {
        company: job.company,
        company_slug: job.company_slug,
        company_logo: job.company_logo,
        source: job.source,
      });

      const payload = {
        title: job.title,
        company: job.company,
        company_id, // ← Now properly set
        location: job.location,
        remote_type: job.remote_type,
        employment_type: job.employment_type,
        salary: job.salary,
        source: job.source,
        source_url: job.source_url,
        apply_url: job.apply_url,
        posted_at: job.posted_at,
        scraped_at: job.scraped_at,
        checksum: job.checksum,
        updated_at: job.updated_at,
        slug: job.slug,
        description: job.description,
        category: job.category,
        tags: job.tags,
        company_slug: job.company_slug,
        company_logo: job.company_logo,
      };

      const { error } = await supabase
        .from('jobs')
        .upsert(
          {
            ...payload,
            created_at: new Date().toISOString(),
          },
          {
            onConflict: 'checksum',
          }
        );

      if (error) {
        console.error(`❌ Error upserting job: ${job.title} - ${error.message}`);
        errorCount++;
      } else {
        upsertedCount++;
      }
    }

    console.log(`✅ Finished. ${jobs.length} jobs processed, ${upsertedCount} jobs upserted.`);
    if (errorCount > 0) {
      console.log(`⚠️  ${errorCount} jobs failed to upsert.`);
    }

    // Determine status based on errors
    const status: "success" | "warning" = errorCount === 0 ? "success" : "warning";

    // Send Discord log
    await sendCronDiscordLog({
      job: "scrape-remotive",
      status,
      stats: {
        fetched: remotiveJobs.length,
        processed: jobs.length,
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
    const errorMsg = axios.isAxiosError(error)
      ? `Network error: ${error.message}${error.response ? ` (Status: ${error.response.status})` : ''}`
      : error instanceof Error ? error.message : String(error);

    console.error(`❌ ${errorMsg}`);

    // Send Discord log for error
    await sendCronDiscordLog({
      job: "scrape-remotive",
      status: "error",
      note: errorMsg,
    });

    throw new Error(errorMsg);
  }
}

if (require.main === module) {
  runScrapeRemotive()
    .then(() => {
      console.log('✨ Scraping completed');
      process.exit(0);
    })
    .catch((error) => {
      console.error('💥 Fatal error:', error);
      process.exit(1);
    });
}

