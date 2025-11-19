/**
 * Build apply URL for jobs, with special handling for ATS jobs
 * For Ashby jobs, constructs URL using ats_key instead of company_slug
 */

export interface JobWithCompany {
  ats_provider?: string | null;
  source?: string | null; // jobs.source column (e.g., 'ashby')
  ashby_id?: string | null;
  source_job_id?: string | null;
  ats_key?: string | null; // jobs.ats_key column
  company_ats_key?: string | null; // companies.ats_key from joined query
  company_slug?: string | null;
  apply_url?: string | null;
}

export function buildApplyUrl(job: JobWithCompany): string | null {
  // If apply_url is null, return null
  if (!job.apply_url) {
    return null;
  }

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

  // Priority: company.ats_key > job.ats_key > company_slug (fallback)
  // If company.ats_key exists → ALWAYS use it
  // If ats_key is NULL → fallback to company_slug (temporary)
  const atsKey = job.company_ats_key || job.ats_key || job.company_slug;

  if (!atsKey) {
    return job.apply_url;
  }

  return `https://jobs.ashbyhq.com/${atsKey}/${ashbyId}`;
}

