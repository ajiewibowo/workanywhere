/**
 * Get company logo URL with fallback logic
 * Priority: logo_url > Logo.dev (if domain available) > null
 */
export function getCompanyLogoUrl(company: {
  logo_url: string | null;
  domain: string | null;
}): string | null {
  // Priority 1: Use logo_url if available
  if (company.logo_url && company.logo_url.trim() !== "") {
    return company.logo_url;
  }

  // Priority 2: Use Logo.dev if domain and token are available
  const token = process.env.NEXT_PUBLIC_LOGODEV_TOKEN;
  if (company.domain && token) {
    return `https://img.logo.dev/${company.domain}?token=${token}`;
  }

  // Priority 3: No logo available
  return null;
}

