import { SupabaseClient } from '@supabase/supabase-js';
import { getJobSlugCandidates } from './getJobSlugCandidates';
import { isJobSlugUniqueViolation } from './isJobSlugUniqueViolation';

export type UpsertJobInput = {
  // Required fields for slug generation
  title: string;
  source: string;
  source_job_id?: string;
  company: string;

  // All other job fields
  company_id: string;
  location?: string | null;
  remote_type?: string | null;
  employment_type?: string | null;
  salary?: string | null;
  source_url: string;
  apply_url: string;
  posted_at: string;
  scraped_at: string;
  checksum: string;
  updated_at: string;
  description?: string;
  category?: string | null;
  tags?: string[];
  company_slug: string;
  company_logo?: string | null;
};

/**
 * Upsert a job with automatic slug fallback handling
 *
 * This function attempts to insert/update a job using multiple slug candidates.
 * If the primary slug (based on title only) conflicts, it falls back to a
 * slug with a short hash appended.
 *
 * This ensures jobs can always be inserted while maintaining clean URLs.
 *
 * @param supabase - Supabase client instance
 * @param job - Job data to upsert
 * @returns The upserted job data
 * @throws Error if all slug candidates fail or if a non-slug error occurs
 */
export async function upsertJobWithSlugFallback(
  supabase: SupabaseClient,
  job: UpsertJobInput
): Promise<any> {
  const slugCandidates = getJobSlugCandidates({
    title: job.title,
    source: job.source,
    sourceJobId: job.source_job_id,
    companyName: job.company,
  });

  if (slugCandidates.length === 0) {
    throw new Error(
      `Cannot generate valid slug for job: "${job.title}"`
    );
  }

  let lastError: any = null;

  // Try each slug candidate in order
  for (let i = 0; i < slugCandidates.length; i++) {
    const slug = slugCandidates[i];

    try {
      const { data, error } = await supabase
        .from('jobs')
        .upsert(
          {
            ...job,
            slug,
            created_at: new Date().toISOString(),
          },
          {
            onConflict: 'checksum',
          }
        )
        .select()
        .single();

      if (error) {
        // Check if this is a slug unique violation
        if (isJobSlugUniqueViolation(error)) {
          // Store the error and try next candidate
          lastError = error;
          continue;
        } else {
          // This is a different error - throw immediately
          throw error;
        }
      }

      // Success! Return the upserted job
      return data;
    } catch (error) {
      // Check if this is a slug unique violation
      if (isJobSlugUniqueViolation(error)) {
        lastError = error;
        continue;
      } else {
        // This is a different error - throw immediately
        throw error;
      }
    }
  }

  // All slug candidates failed
  throw new Error(
    `All slug candidates conflict for job "${job.title}". ` +
    `Tried: ${slugCandidates.join(', ')}. ` +
    `Last error: ${lastError?.message || 'Unknown'}`
  );
}
