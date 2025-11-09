/**
 * Get the canonical site URL, always with www subdomain
 * Uses NEXT_PUBLIC_SITE_URL env var if set, otherwise defaults to https://www.workanywhere.pro
 */
export function getSiteUrl(): string {
  const envUrl = process.env.NEXT_PUBLIC_SITE_URL;
  
  // If env var is set, normalize it to ensure www
  if (envUrl) {
    try {
      const url = new URL(envUrl);
      // Force www subdomain
      if (!url.hostname.startsWith("www.")) {
        url.hostname = "www." + url.hostname;
      }
      return url.origin;
    } catch {
      // If URL parsing fails, fallback to default
      return "https://www.workanywhere.pro";
    }
  }
  
  // Default fallback
  return "https://www.workanywhere.pro";
}

