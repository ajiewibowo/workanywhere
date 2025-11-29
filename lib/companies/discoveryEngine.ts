/**
 * Company Discovery Engine v3 (Serper.dev)
 *
 * Discovers public URLs for companies using Serper.dev Google Search:
 * - Official website
 * - LinkedIn company page
 * - GitHub organization
 * - Crunchbase profile
 * - Stackshare profile
 *
 * Usage:
 * ```ts
 * const results = await discoverCompanyUrls("Mozilla");
 * console.log(results.linkedin); // => "https://www.linkedin.com/company/mozilla-corporation"
 * ```
 */

import { serperSearch, extractMultipleUrls, type SerperSearchResponse } from "../utils/serper";
import { parseHost } from "../utils/domain";

export interface CompanyDiscoveryResult {
  /**
   * Official company website (if found)
   */
  website: string | null;

  /**
   * LinkedIn company page URL
   */
  linkedin: string | null;

  /**
   * GitHub organization URL
   */
  github: string | null;

  /**
   * Crunchbase organization URL
   */
  crunchbase: string | null;

  /**
   * Stackshare company page URL
   */
  stackshare: string | null;

  /**
   * Inferred domain from discovered URLs
   */
  domain: string | null;

  /**
   * Knowledge Graph data from Serper (if available)
   */
  knowledgeGraph?: {
    title?: string;
    type?: string;
    website?: string;
    description?: string;
  };

  /**
   * Raw Serper response for debugging
   */
  raw?: SerperSearchResponse;
}

/**
 * Discover company URLs using Serper.dev Google Search
 *
 * Strategy:
 * 1. Run a single broad query: "${companyName} company official site linkedin github"
 * 2. Extract specific URLs from organic results by pattern matching
 * 3. Infer domain from discovered URLs
 *
 * @param companyName - Company name to discover
 * @param options - Optional search parameters
 * @returns CompanyDiscoveryResult with discovered URLs
 */
export async function discoverCompanyUrls(
  companyName: string,
  options?: {
    /**
     * Include raw Serper response in result (for debugging)
     */
    includeRaw?: boolean;

    /**
     * Custom query override (default: "${companyName} company official site")
     */
    customQuery?: string;
  }
): Promise<CompanyDiscoveryResult> {
  const query = options?.customQuery || `${companyName} company official site linkedin github`;

  console.log(`[discovery] Searching for: ${companyName}`);

  let serperResponse: SerperSearchResponse | null;

  try {
    serperResponse = await serperSearch(query);
  } catch (err) {
    console.error(`[discovery] Serper search failed for ${companyName}:`, err);

    // Return empty result on failure
    return {
      website: null,
      linkedin: null,
      github: null,
      crunchbase: null,
      stackshare: null,
      domain: null,
    };
  }

  // If Serper is disabled (null response), return empty discovery result
  if (!serperResponse) {
    console.log(
      `[discovery] Serper disabled or missing API key, skipping discovery for: ${companyName}`
    );

    return {
      website: null,
      linkedin: null,
      github: null,
      crunchbase: null,
      stackshare: null,
      domain: null,
    };
  }

  // Extract URLs by pattern matching
  const urls = extractMultipleUrls(serperResponse, {
    linkedin: "linkedin.com/company",
    github: "github.com/",
    crunchbase: "crunchbase.com/organization",
    stackshare: "stackshare.io/",
  });

  // Extract Knowledge Graph website if available
  const kgWebsite = serperResponse.knowledgeGraph?.website || null;

  // Determine official website:
  // 1. Knowledge Graph website (most reliable)
  // 2. First organic result that's NOT linkedin/github/crunchbase/stackshare
  let officialWebsite: string | null = kgWebsite;

  if (!officialWebsite && serperResponse.organic && serperResponse.organic.length > 0) {
    const blockedPatterns = [
      "linkedin.com",
      "github.com",
      "crunchbase.com",
      "stackshare.io",
      "wikipedia.org",
      "facebook.com",
      "twitter.com",
      "youtube.com",
    ];

    for (const result of serperResponse.organic) {
      const link = result.link.toLowerCase();
      const isBlocked = blockedPatterns.some((pattern) => link.includes(pattern));

      if (!isBlocked) {
        officialWebsite = result.link;
        break;
      }
    }
  }

  // Infer domain from official website or Knowledge Graph
  let inferredDomain: string | null = null;

  if (officialWebsite) {
    inferredDomain = parseHost(officialWebsite);
  } else if (kgWebsite) {
    inferredDomain = parseHost(kgWebsite);
  }

  // Build result
  const result: CompanyDiscoveryResult = {
    website: officialWebsite,
    linkedin: urls.linkedin,
    github: urls.github,
    crunchbase: urls.crunchbase,
    stackshare: urls.stackshare,
    domain: inferredDomain,
  };

  // Include Knowledge Graph if available
  if (serperResponse.knowledgeGraph) {
    result.knowledgeGraph = {
      title: serperResponse.knowledgeGraph.title,
      type: serperResponse.knowledgeGraph.type,
      website: serperResponse.knowledgeGraph.website,
      description: serperResponse.knowledgeGraph.description,
    };
  }

  // Include raw response if requested
  if (options?.includeRaw) {
    result.raw = serperResponse;
  }

  // Log discovery summary
  console.log(`[discovery] ${companyName} results:`);
  console.log(`  website    → ${result.website || "❌"}`);
  console.log(`  linkedin   → ${result.linkedin || "❌"}`);
  console.log(`  github     → ${result.github || "❌"}`);
  console.log(`  crunchbase → ${result.crunchbase || "❌"}`);
  console.log(`  stackshare → ${result.stackshare || "❌"}`);
  console.log(`  domain     → ${result.domain || "❌"}`);

  return result;
}

/**
 * Check if discovery result has any useful data
 */
export function hasDiscoveryData(result: CompanyDiscoveryResult): boolean {
  return !!(
    result.website ||
    result.linkedin ||
    result.github ||
    result.crunchbase ||
    result.stackshare ||
    result.domain
  );
}

/**
 * Safe wrapper for discovery with per-run quota limit
 *
 * Usage:
 * ```ts
 * const safeDiscover = createQuotaLimitedDiscovery(50);
 * const result = await safeDiscover("Mozilla"); // Uses quota
 * const result2 = await safeDiscover("Google"); // Uses quota
 * // ... after 50 calls, returns null instead of making API request
 * ```
 */
export function createQuotaLimitedDiscovery(maxQueries: number) {
  let queriesUsed = 0;

  return async (
    companyName: string,
    options?: Parameters<typeof discoverCompanyUrls>[1]
  ): Promise<CompanyDiscoveryResult | null> => {
    if (queriesUsed >= maxQueries) {
      console.log(
        `[discovery] Max queries per run (${maxQueries}) reached, skipping: ${companyName}`
      );
      return null;
    }

    queriesUsed += 1;
    console.log(`[discovery] Query ${queriesUsed}/${maxQueries}`);

    return await discoverCompanyUrls(companyName, options);
  };
}

/**
 * Get current quota usage for a quota-limited discovery function
 * (Note: This is a simple counter approach - for production, you might want a more sophisticated tracking mechanism)
 */
export function getQuotaUsage(fn: any): number {
  // This is a placeholder - the actual implementation would need to expose the counter
  // For now, users should track this externally
  return 0;
}
