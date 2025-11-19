import { createClient } from "@supabase/supabase-js";
import { buildJobSlug, makeSlug } from "../lib/slug";
import { makeJobChecksum } from "../lib/hash";
import { inferJobCategoriesFromTitle } from "./jobs/classifyCategory";

interface JobToUpsert {
  title: string;
  company_name: string;
  company_id: string;
  location: string;
  remote_policy?: string | null;
  employment_type?: string | null;
  description_html?: string | null;
  description_text: string;
  source: string;
  source_url: string;
  apply_url: string;
  posted_at: Date | null;
  source_job_id?: string | null;
  ats_key?: string | null; // For Ashby jobs: store company.ats_key in jobs.ats_key
}

/**
 * Upsert jobs to Supabase with proper deduplication
 */
export async function upsertJobsToSupabase(
  jobs: JobToUpsert[],
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  supabase: any
): Promise<{ inserted: number; updated: number; skipped: number }> {
  let inserted = 0;
  let updated = 0;
  let skipped = 0;

  for (const job of jobs) {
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
        applyUrl: job.apply_url,
      });

      const companySlug = makeSlug(job.company_name);

      // Infer categories from job title
      const rawTitle =
        job.title ??
        job.jobTitle ??
        job.positionTitle ??
        job.name ??
        job.role ??
        "";

      const inferredCategories = inferJobCategoriesFromTitle(rawTitle);
      const categories =
        inferredCategories.length > 0 ? inferredCategories : null;

      // Log category inference
      console.log("[ATS] inferred categories:", rawTitle, "=>", categories);

      // Build job payload
      const jobPayload: any = {
        title: job.title,
        company: job.company_name,
        company_id: job.company_id,
        location: job.location || "Remote",
        remote_type: job.remote_policy || null,
        employment_type: job.employment_type || null,
        salary: null as string | null,
        source: job.source,
        source_url: job.source_url,
        apply_url: job.apply_url,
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
        source_job_id: job.source_job_id || null,
        categories,
      };

      // Add ats_key if provided (for Ashby jobs)
      if (job.ats_key !== undefined) {
        jobPayload.ats_key = job.ats_key;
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
          existingJobId = (existing as { id: string }).id;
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
          existingJobId = (existingByChecksum as { id: string }).id;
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
            skipped++;
          } else {
            throw insertError;
          }
        } else {
          inserted++;
        }
      }
    } catch (error) {
      console.error(
        `  ❌ Error processing job "${job.title}":`,
        error instanceof Error ? error.message : error
      );
      skipped++;
    }
  }

  return { inserted, updated, skipped };
}

