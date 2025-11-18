import { NextResponse } from "next/server";
import { createServerClient } from "@/lib/supabase/server";
import { getSiteUrl } from "@/lib/site";

export type LlmCompaniesResponse = {
  meta: {
    dataset: "workanywhere-remote-companies";
    version: string;
    generatedAt: string;
    itemCount: number;
    docsUrl: string;
  };
  items: LlmCompanySnippet[];
};

export type LlmCompanySnippet = {
  slug: string;
  name: string;
  url: string;
  websiteUrl: string | null;
  logoUrl: string | null;
  openRoles: number;
  primaryLocation: string | null;
  remoteLevel: string | null;
  categories: string[];
  lastJobSeenAt: string | null;
  language: "en";
  type: "company";
};

export const revalidate = 3600; // 1 jam
export const runtime = "nodejs";

/**
 * Normalize string value, converting "null", "n/a", "unknown" strings to null
 */
const normalizeStringOrNull = (value?: string | null): string | null => {
  if (!value) return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  const lowered = trimmed.toLowerCase();
  if (["null", "n/a", "unknown"].includes(lowered)) return null;
  return trimmed;
};

/**
 * Map remote level from database format to API format
 */
function mapRemoteLevel(
  level: "remote_first" | "remote_friendly" | "hybrid" | "office_first" | "unknown" | null | undefined
): string | null {
  if (!level || level === "unknown") return null;
  
  const map: Record<string, string> = {
    remote_first: "remote-first",
    remote_friendly: "remote-friendly",
    hybrid: "hybrid",
    office_first: "office-first",
  };
  
  return map[level] || null;
}

/**
 * Format date to YYYY-MM-DD
 */
function formatDate(date: string | null | undefined): string | null {
  if (!date) return null;
  
  // If already in YYYY-MM-DD format
  if (/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return date;
  }
  
  // If ISO string, extract YYYY-MM-DD
  if (date.includes("T")) {
    return date.slice(0, 10);
  }
  
  // Try to parse and format
  try {
    const parsed = new Date(date);
    if (!isNaN(parsed.getTime())) {
      return parsed.toISOString().slice(0, 10);
    }
  } catch {
    // Ignore parsing errors
  }
  
  return null;
}

/**
 * Build website URL from domain or website_url
 */
function buildWebsiteUrl(domain: string | null, websiteUrl: string | null): string | null {
  if (websiteUrl) {
    // Ensure it starts with http:// or https://
    if (websiteUrl.startsWith("http://") || websiteUrl.startsWith("https://")) {
      return websiteUrl;
    }
    return `https://${websiteUrl}`;
  }
  
  if (domain) {
    return `https://${domain}`;
  }
  
  return null;
}

export async function GET() {
  try {
    const supabase = createServerClient();
    const baseUrl = getSiteUrl();
    
    // Fetch top remote companies with insights
    // Use LEFT JOIN to company_insights (similar to getCompanies pattern)
    // Order by open_positions_count DESC first to prioritize companies with most open roles
    // Then filter and re-sort in memory using insights data if available
    const { data: companiesData, error: companiesError } = await supabase
      .from("companies")
      .select(`
        id,
        name,
        slug,
        domain,
        logo_url,
        headquarters,
        industry,
        open_positions_count,
        company_insights (
          total_open_positions,
          last_job_posted_at,
          remote_level
        )
      `)
      .order("open_positions_count", { ascending: false })
      .order("name", { ascending: true })
      .limit(500); // Fetch top 500 by open_positions_count, then filter and limit to top 200

    if (companiesError) {
      console.error("[llm-top-remote-companies] Error fetching companies:", companiesError);
      return NextResponse.json(
        { error: "Internal server error" },
        { status: 500 }
      );
    }

    if (!companiesData || companiesData.length === 0) {
      const response: LlmCompaniesResponse = {
        meta: {
          dataset: "workanywhere-remote-companies",
          version: new Date().toISOString().slice(0, 10),
          generatedAt: new Date().toISOString(),
          itemCount: 0,
          docsUrl: `${baseUrl}/companies`,
        },
        items: [],
      };
      
      return NextResponse.json(response, {
        status: 200,
        headers: {
          "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
        },
      });
    }

    // Transform companies data
    const companiesWithInsights = companiesData.map((company: any) => {
      const insights = Array.isArray(company.company_insights)
        ? company.company_insights[0]
        : company.company_insights;
      
      // Prefer total_open_positions from insights, fallback to open_positions_count from companies table
      const totalOpenPositions = insights?.total_open_positions ?? company.open_positions_count ?? 0;
      const lastJobPostedAt = insights?.last_job_posted_at ?? null;
      const remoteLevel = insights?.remote_level ?? null;
      
      return {
        company,
        totalOpenPositions,
        lastJobPostedAt,
        remoteLevel,
      };
    });

    // Filter companies with open positions > 0 and sort
    const filteredCompanies = companiesWithInsights
      .filter((item) => item.totalOpenPositions > 0)
      .sort((a, b) => {
        // Primary: open roles DESC
        if (a.totalOpenPositions !== b.totalOpenPositions) {
          return b.totalOpenPositions - a.totalOpenPositions;
        }
        // Secondary: name ASC
        return a.company.name.localeCompare(b.company.name);
      })
      .slice(0, 200); // Limit to top 200 companies

    // Map to LlmCompanySnippet format
    const items: LlmCompanySnippet[] = filteredCompanies.map((item) => {
      const { company, totalOpenPositions, lastJobPostedAt, remoteLevel } = item;
      
      return {
        slug: company.slug,
        name: company.name,
        url: `${baseUrl}/companies/${company.slug}`,
        websiteUrl: buildWebsiteUrl(company.domain, null),
        logoUrl: company.logo_url,
        openRoles: totalOpenPositions,
        primaryLocation: normalizeStringOrNull(
          company.headquarters as string | null
        ),
        remoteLevel: mapRemoteLevel(remoteLevel),
        categories: (() => {
          const industry = normalizeStringOrNull(company.industry as string | null);
          return industry ? [industry] : [];
        })(),
        lastJobSeenAt: formatDate(lastJobPostedAt),
        language: "en",
        type: "company",
      };
    });

    // Get today's date in YYYY-MM-DD format
    const today = new Date().toISOString().slice(0, 10);

    const response: LlmCompaniesResponse = {
      meta: {
        dataset: "workanywhere-remote-companies",
        version: today,
        generatedAt: new Date().toISOString(),
        itemCount: items.length,
        docsUrl: `${baseUrl}/companies`,
      },
      items,
    };

    return NextResponse.json(response, {
      status: 200,
      headers: {
        "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
      },
    });
  } catch (error) {
    console.error("[llm-top-remote-companies] Error generating LLM companies response:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

