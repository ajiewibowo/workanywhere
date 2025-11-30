/**
 * OG Image URL generator
 * Returns full absolute URLs for OG images
 */

import { getSiteUrl } from "@/lib/site";

/**
 * Gets the OG image URL for a given type and data
 * 
 * Rules:
 * - Return full absolute URL: https://www.workanywhere.pro/og/${type}?title=...
 * - Text max 60 chars & URL encoded
 * - Support optional params like companyLogo, role, etc.
 * 
 * @param type - The type of OG image (job, roleCategory, company, guide, definition)
 * @param data - Data object with title, companyName, companyLogo, role, etc.
 * @returns Full absolute URL to OG image
 */
export function getOgImage(
  type: string,
  data: {
    title?: string | null;
    companyName?: string | null;
    companyLogo?: string | null;
    role?: string | null;
    [key: string]: any;
  }
): string {
  const siteUrl = getSiteUrl();
  const baseUrl = `${siteUrl}/og/${type}`;

  const params = new URLSearchParams();

  // Truncate title to max 60 chars and URL encode
  if (data.title) {
    const truncatedTitle = data.title.length > 60 
      ? data.title.slice(0, 57) + "..." 
      : data.title;
    params.append("title", truncatedTitle);
  }

  // Add optional params
  if (data.companyName) {
    const truncatedCompany = data.companyName.length > 60 
      ? data.companyName.slice(0, 57) + "..." 
      : data.companyName;
    params.append("company", truncatedCompany);
  }

  if (data.companyLogo) {
    params.append("companyLogo", data.companyLogo);
  }

  if (data.role) {
    const truncatedRole = data.role.length > 60 
      ? data.role.slice(0, 57) + "..." 
      : data.role;
    params.append("role", truncatedRole);
  }

  // Add any other params
  Object.keys(data).forEach((key) => {
    if (!["title", "companyName", "companyLogo", "role"].includes(key) && data[key]) {
      const value = String(data[key]);
      if (value.length <= 200) {
        // Only add reasonable length params
        params.append(key, value);
      }
    }
  });

  const queryString = params.toString();
  return queryString ? `${baseUrl}?${queryString}` : baseUrl;
}

