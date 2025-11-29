/**
 * Serper.dev API client for Google Search
 *
 * Usage:
 * - Set SERPER_API_KEY in your environment
 * - Call serperSearch(query) to get organic search results
 * - If SERPER_API_KEY is missing, serperSearch() returns null (gracefully disabled)
 *
 * Docs: https://serper.dev/api-documentation
 */

const SERPER_SEARCH_ENDPOINT = "https://google.serper.dev/search";

// Lazy-loaded API key with one-time warning
let cachedSerperApiKey: string | null | undefined;
let hasLoggedMissingKey = false;

/**
 * Get Serper API key (lazy-loaded from env)
 * Returns null if missing, with a one-time warning
 */
function getSerperApiKey(): string | null {
  // Return cached value if already loaded
  if (cachedSerperApiKey !== undefined) {
    return cachedSerperApiKey;
  }

  const key = process.env.SERPER_API_KEY;
  if (!key) {
    cachedSerperApiKey = null;

    // Log warning only once
    if (!hasLoggedMissingKey) {
      hasLoggedMissingKey = true;
      console.warn(
        "⚠️  SERPER_API_KEY not set – Serper.dev discovery is disabled. " +
          "Add it to your .env.local or server environment to enable company discovery."
      );
    }

    return null;
  }

  cachedSerperApiKey = key;
  return key;
}

export interface SerperOrganicResult {
  title: string;
  link: string;
  snippet?: string;
  date?: string;
  source?: string;
  position?: number;
}

export interface SerperKnowledgeGraph {
  title?: string;
  type?: string;
  website?: string;
  description?: string;
  attributes?: Record<string, string>;
  [key: string]: any;
}

export interface SerperSearchResponse {
  organic?: SerperOrganicResult[];
  knowledgeGraph?: SerperKnowledgeGraph;
  answerBox?: any;
  searchParameters?: {
    q?: string;
    type?: string;
    engine?: string;
  };
  [key: string]: any;
}

export interface SerperSearchOptions {
  /**
   * Search query string
   */
  q: string;

  /**
   * Language code (default: "en")
   */
  hl?: string;

  /**
   * Country code (default: "us")
   */
  gl?: string;

  /**
   * Number of results (default: 10)
   */
  num?: number;
}

/**
 * Perform a Google search via Serper.dev API
 *
 * @param query - Search query string OR options object
 * @returns Serper search response with organic results, or null if Serper is disabled (no API key)
 * @throws Error only if API request fails (network/API errors)
 */
export async function serperSearch(
  query: string | SerperSearchOptions
): Promise<SerperSearchResponse | null> {
  const apiKey = getSerperApiKey();

  // If no API key, return null gracefully (Serper disabled)
  if (!apiKey) {
    return null;
  }

  // Normalize input to options object
  const options: SerperSearchOptions = typeof query === "string"
    ? { q: query, hl: "en", gl: "us" }
    : { hl: "en", gl: "us", ...query };

  const payload = {
    q: options.q,
    hl: options.hl,
    gl: options.gl,
    ...(options.num ? { num: options.num } : {}),
  };

  try {
    const res = await fetch(SERPER_SEARCH_ENDPOINT, {
      method: "POST",
      headers: {
        "X-API-KEY": apiKey,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    });

    const data = (await res.json()) as SerperSearchResponse;

    if (!res.ok) {
      const errorMsg = (data as any)?.message || `${res.status} ${res.statusText}`;
      throw new Error(`Serper API error: ${errorMsg}`);
    }

    // Log warning if no organic results
    if (!data.organic || data.organic.length === 0) {
      console.warn(`[serper] No organic results for query: "${options.q}"`);
    }

    return data;
  } catch (err) {
    if (err instanceof Error) {
      throw new Error(`Serper.dev request failed: ${err.message}`);
    }
    throw err;
  }
}

/**
 * Extract domain/URL from organic results that match a specific pattern
 *
 * Example:
 * ```ts
 * const results = await serperSearch("Mozilla company");
 * const linkedin = extractUrlByPattern(results, "linkedin.com/company");
 * // => "https://www.linkedin.com/company/mozilla-corporation"
 * ```
 */
export function extractUrlByPattern(
  response: SerperSearchResponse | null,
  pattern: string
): string | null {
  if (!response || !response.organic || response.organic.length === 0) {
    return null;
  }

  const lowerPattern = pattern.toLowerCase();

  for (const result of response.organic) {
    const link = result.link.toLowerCase();
    if (link.includes(lowerPattern)) {
      return result.link;
    }
  }

  return null;
}

/**
 * Extract multiple URLs by patterns (e.g., LinkedIn, GitHub, Crunchbase)
 *
 * Example:
 * ```ts
 * const results = await serperSearch("Mozilla company");
 * const urls = extractMultipleUrls(results, {
 *   linkedin: "linkedin.com/company",
 *   github: "github.com/",
 *   crunchbase: "crunchbase.com/organization"
 * });
 * // => { linkedin: "https://...", github: "https://...", ... }
 * ```
 */
export function extractMultipleUrls(
  response: SerperSearchResponse | null,
  patterns: Record<string, string>
): Record<string, string | null> {
  const results: Record<string, string | null> = {};

  for (const [key, pattern] of Object.entries(patterns)) {
    results[key] = extractUrlByPattern(response, pattern);
  }

  return results;
}
