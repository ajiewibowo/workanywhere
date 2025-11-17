/**
 * Get company logo URL from database
 * Returns logo_url if available, otherwise null
 * No client-side logo fallback - database is the single source of truth (Logo Pipeline V3)
 *
 * @param company - Company object with logo_url (domain is ignored but kept for backward compatibility)
 */
export function getCompanyLogoUrl(company: {
  logo_url: string | null;
  domain?: string | null; // Kept for backward compatibility, but ignored
}): string | null {
  // Return logo_url if available, otherwise null
  if (company.logo_url && company.logo_url.trim() !== "") {
    return company.logo_url;
  }

  // No logo available - fallback handled by UI components
  return null;
}
