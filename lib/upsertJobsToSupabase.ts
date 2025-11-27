import { createClient } from "@supabase/supabase-js";
import { makeJobChecksum } from "../lib/hash";
import { inferJobCategoriesFromTitle } from "./jobs/classifyCategory";
import { getJobSlugCandidates } from "./getJobSlugCandidates";
import { isJobSlugUniqueViolation } from "./isJobSlugUniqueViolation";
import { generateCompanySlug } from "./generateCompanySlug";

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
      // Generate slug candidates
      const slugCandidates = getJobSlugCandidates({
        title: job.title,
        source: job.source,
        sourceJobId: job.source_job_id || undefined,
        companyName: job.company_name,
      });

      if (slugCandidates.length === 0) {
        console.warn(`  ⚠️  Skipping job (cannot generate slug): ${job.title}`);
        skipped++;
        continue;
      }

      const checksum = makeJobChecksum({
        title: job.title,
        company: job.company_name,
        applyUrl: job.apply_url,
      });

      // Generate company slug using unified function
      const companySlug = generateCompanySlug(job.company_name);

      // Infer categories from job title
      const rawTitle = job.title || "";

      const inferredCategories = inferJobCategoriesFromTitle(rawTitle);
      const categories =
        inferredCategories.length > 0 ? inferredCategories : null;

      // Log category inference
      console.log("[ATS] inferred categories:", rawTitle, "=>", categories);

      // Build base job payload (without slug)
      const baseJobPayload: any = {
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
        description: job.description_text,
        description_html: job.description_html || null,
        company_slug: companySlug,
        is_ats: true,
        source_job_id: job.source_job_id || null,
        categories,
      };

      // Add ats_key if provided (for Ashby jobs)
      if (job.ats_key !== undefined) {
        baseJobPayload.ats_key = job.ats_key;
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
        // Update existing job - try each slug candidate until one works
        let updateSuccess = false;
        let lastUpdateError: any = null;

        for (const slug of slugCandidates) {
          const { error: updateError } = await supabase
            .from("jobs")
            .update({
              ...baseJobPayload,
              slug,
              updated_at: new Date().toISOString(),
            })
            .eq("id", existingJobId);

          if (updateError) {
            if (isJobSlugUniqueViolation(updateError)) {
              lastUpdateError = updateError;
              continue; // Try next slug candidate
            } else {
              throw updateError; // Non-slug error, throw immediately
            }
          }

          updateSuccess = true;
          break;
        }

        if (!updateSuccess) {
          throw new Error(
            `All slug candidates failed for job "${job.title}": ${lastUpdateError?.message || 'Unknown error'}`
          );
        }

        updated++;
      } else {
        // Insert new job - try each slug candidate until one works
        let insertSuccess = false;
        let lastInsertError: any = null;

        for (const slug of slugCandidates) {
          const { error: insertError } = await supabase
            .from("jobs")
            .insert({
              ...baseJobPayload,
              slug,
              created_at: new Date().toISOString(),
            });

          if (insertError) {
            if (isJobSlugUniqueViolation(insertError)) {
              lastInsertError = insertError;
              continue; // Try next slug candidate
            } else if (insertError.code === "23505") {
              // Other unique constraint violation (not slug)
              skipped++;
              insertSuccess = true; // Mark as handled
              break;
            } else {
              throw insertError; // Non-slug, non-conflict error, throw immediately
            }
          }

          insertSuccess = true;
          inserted++;
          break;
        }

        if (!insertSuccess) {
          throw new Error(
            `All slug candidates failed for job "${job.title}": ${lastInsertError?.message || 'Unknown error'}`
          );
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

