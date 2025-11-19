/**
 * Build apply URL for jobs, with special handling for ATS jobs
 * For Ashby jobs, constructs URL using ats_key instead of company_slug
 */

export interface JobWithCompany {
  ats_provider?: string | null;
  source?: string | null; // jobs.source column (e.g., 'ashby')
  ashby_id?: string | null;
  source_job_id?: string | null;
  ats_key?: string | null;
  company_ats_key?: string | null;
  company_slug?: string | null;
  apply_url: string;
}

export function buildApplyUrl(job: JobWithCompany): string {
  // Determine if this is an Ashby job (check both ats_provider and source)
  const isAshby = job.ats_provider === 'ashby' || job.source === 'ashby';
  
  if (!isAshby) {
    return job.apply_url;
  }

  // Get Ashby job ID (prefer ashby_id, fallback to source_job_id)
  const ashbyId = job.ashby_id || job.source_job_id;
  
  if (!ashbyId) {
    return job.apply_url;
  }

  // 🆕 FIX: Always use ats_key for Ashby URL
  const ashbySlug =
    job.ats_key ||
    job.company_ats_key || // fallback if joined query has ats_key alias
    job.company_slug;       // last fallback (still better than nothing)

  if (!ashbySlug) {
    return job.apply_url;
  }

  return `https://jobs.ashbyhq.com/${ashbySlug}/${ashbyId}`;
}

