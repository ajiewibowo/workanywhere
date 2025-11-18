// lib/logos/fetchLogoForDomain.ts
// Logo Pipeline V3: Efficient logo fetching with remotive priority
// Returns logo URL and source information

import { parseHost } from "@/lib/utils/domain";

export interface FetchLogoResult {
  ok: boolean;
  url?: string;
  provider?: "remotive" | "google" | "duckduckgo" | "generated";
  status?: "ok" | "blocked" | "no-domain" | "failed";
}

/**
 * Check if a logo URL is from remotive
 */
function isRemotiveLogo(url: string | null | undefined): boolean {
  if (!url) return false;
  return url.includes("remotive.com") && url.includes("/job/") && url.includes("/logo");
}

/**
 * Fetch image metadata (size and content-type)
 * Returns { ok, size, contentType } where size is in bytes
 */
async function fetchImageMetadata(url: string, timeoutMs: number = 5000): Promise<{
  ok: boolean;
  size: number;
  contentType: string;
}> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(url, {
      method: "HEAD",
      signal: controller.signal,
      redirect: "follow",
    });

    clearTimeout(timeoutId);

    const contentLength = response.headers.get("content-length");
    const contentType = response.headers.get("content-type") || "";
    const size = contentLength ? parseInt(contentLength, 10) : 0;

    return {
      ok: response.ok && contentType.toLowerCase().startsWith("image/") && size > 0,
      size,
      contentType,
    };
  } catch (error) {
    clearTimeout(timeoutId);
    return { ok: false, size: 0, contentType: "" };
  }
}

/**
 * Fetch logo URL for a domain
 * Logo Pipeline V3 Priority:
 * 1. Remotive-hosted logos (if current logo_url matches remotive pattern)
 * 2. Google S2 favicon (with >500 bytes validation)
 * 3. Fallback SVG (handled by caller)
 * 
 * Returns result with provider and status information
 */
export async function fetchLogoForDomain(
  domain: string | null | undefined,
  currentLogoUrl?: string | null
): Promise<FetchLogoResult> {
  // Handle missing domain
  if (!domain || domain.trim() === '') {
    return {
      ok: false,
      status: 'no-domain',
    };
  }

  // Early domain validation
  const parsedDomain = parseHost(domain);
  if (!parsedDomain) {
    return {
      ok: false,
      status: 'blocked',
    };
  }

  const clean = parsedDomain.trim().toLowerCase();
  if (!clean) {
    return {
      ok: false,
      status: 'blocked',
    };
  }

  // Priority 1: Check if current logo is from remotive
  if (currentLogoUrl && isRemotiveLogo(currentLogoUrl)) {
    // Validate remotive logo is still accessible
    const metadata = await fetchImageMetadata(currentLogoUrl);
    if (metadata.ok) {
      console.log(`[logo] remotive success: ${clean}`);
      return {
        ok: true,
        url: currentLogoUrl,
        provider: "remotive",
        status: "ok",
      };
    }
  }

  // Priority 2: Try Google S2 favicon with size validation
  try {
    const googleUrl = `https://www.google.com/s2/favicons?domain=${encodeURIComponent(clean)}&sz=128`;
    
    const metadata = await fetchImageMetadata(googleUrl);
    
    if (metadata.ok) {
      // Validate: must be >500 bytes and valid MIME type
      const MIN_SIZE_BYTES = 500;
      const isValidMime = metadata.contentType.toLowerCase().includes("image/png") ||
                          metadata.contentType.toLowerCase().includes("image/x-icon");

      if (metadata.size > MIN_SIZE_BYTES && isValidMime) {
        console.log(`[logo] google success: ${clean} | ${metadata.size} bytes | ${metadata.contentType}`);
        return {
          ok: true,
          url: googleUrl,
          provider: "google",
          status: "ok",
        };
      } else {
        if (metadata.size <= MIN_SIZE_BYTES) {
          console.log(`[logo] google rejected: too small (${metadata.size} bytes)`);
        }
        if (!isValidMime) {
          console.log(`[logo] google rejected: invalid mime (${metadata.contentType})`);
        }
      }
    }
  } catch (err) {
    // Continue to next provider
  }

  // Priority 3: Try DuckDuckGo icon
  try {
    const duckduckgoUrl = `https://icons.duckduckgo.com/ip3/${clean}.ico`;
    const metadata = await fetchImageMetadata(duckduckgoUrl);
    
    if (metadata.ok) {
      // Validate: must be >100 bytes (DuckDuckGo icons are usually smaller than Google)
      const MIN_SIZE_BYTES = 100;
      if (metadata.size > MIN_SIZE_BYTES) {
        console.log(`[logo] duckduckgo success: ${clean} | ${metadata.size} bytes | ${metadata.contentType}`);
        return {
          ok: true,
          url: duckduckgoUrl,
          provider: "duckduckgo",
          status: "ok",
        };
      } else {
        console.log(`[logo] duckduckgo rejected: too small (${metadata.size} bytes)`);
      }
    }
  } catch (err) {
    // Continue to fallback
  }

  // All providers failed - caller should generate fallback SVG
  return {
    ok: false,
    status: 'failed',
  };
}

