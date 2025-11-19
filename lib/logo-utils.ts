/**
 * Sanitize logo URL by filtering out broken Remotive logos
 * @param url - Logo URL to sanitize
 * @returns Sanitized URL or null if it's a Remotive URL
 */
export function sanitizeLogo(url: string | null | undefined): string | null {
  if (!url) return null;
  
  // Filter out Remotive URLs (broken due to Cloudflare)
  if (url.toLowerCase().includes('remotive.com')) {
    return null;
  }
  
  return url;
}

/**
 * Job-like interface for logo URL extraction
 */
interface JobLike {
  company_logo?: string | null;
  company_domain?: string | null;
}

/**
 * Company-like interface for logo URL extraction
 */
interface CompanyLike {
  logo_url?: string | null;
  domain?: string | null;
}

/**
 * Get logo URL with priority:
 * 1. companies.logo_url (sanitized)
 * 2. job.company_logo (sanitized)
 * 3. Google favicon from domain
 * 
 * @param job - Job object with company_logo field
 * @param company - Optional company object with logo_url and domain
 * @returns Logo URL or null
 */
export function getJobLogoUrl(
  job: JobLike,
  company?: CompanyLike | null
): string | null {
  // Priority 1: companies.logo_url (sanitized)
  const companyLogo = sanitizeLogo(company?.logo_url ?? null);
  if (companyLogo) {
    return companyLogo;
  }
  
  // Priority 2: job.company_logo (sanitize to remove Remotive)
  const jobLogo = sanitizeLogo(job.company_logo ?? null);
  if (jobLogo) {
    return jobLogo;
  }
  
  // Priority 3: Google favicon from domain
  const domain = company?.domain ?? job.company_domain ?? null;
  if (domain) {
    return `https://www.google.com/s2/favicons?domain=${domain}&sz=128`;
  }
  
  return null;
}

