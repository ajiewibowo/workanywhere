import { NextResponse } from "next/server";
import { allGuides, type GuidePage } from "@/data/guides";
import { getSiteUrl } from "@/lib/site";

type LlmGuideSnippet = {
  slug: string;
  name: string;
  url: string;
  shortSummary: string;
  category: string | null;
  categoryLabel: string | null;
  lastUpdated: string | null;
  readingTimeMinutes: number | null;
  tags: string[];
  language: "en";
  type: "guide";
};

type LlmGuidesResponse = {
  meta: {
    dataset: "workanywhere-remote-guides";
    version: string; // YYYY-MM-DD (tanggal hari ini)
    generatedAt: string; // ISO timestamp new Date().toISOString()
    itemCount: number;
    docsUrl: string; // `${getSiteUrl()}/guides`
  };
  items: LlmGuideSnippet[];
};

export const revalidate = 3600; // 1 jam
export const runtime = "nodejs";

/**
 * Category mapping from guide slug to category label
 * Based on guideCategoryBySlug from app/guides/page.tsx
 */
const guideCategoryBySlug: Record<string, string> = {
  // Job board / discovery fundamentals
  "best-remote-job-boards": "Job boards & platforms",
  "what-is-a-remote-job-board": "Job boards & platforms",
  "how-remote-job-boards-work": "Job boards & platforms",
  "ai-powered-job-boards": "Job boards & platforms",
  "remote-job-board-comparison": "Job boards & platforms",

  // Job search fundamentals
  "how-to-find-remote-jobs": "Job search fundamentals",
  "remote-job-search-tips": "Job search fundamentals",
  "how-to-land-your-first-remote-job": "Job search fundamentals",
  "how-to-avoid-remote-job-scams": "Job search fundamentals",
  "best-time-to-apply-for-remote-jobs": "Job search fundamentals",

  // By role / career path
  "remote-software-engineer-jobs": "By role: Engineering & Tech",
  "remote-data-analyst-jobs": "By role: Engineering & Tech",
  "remote-product-designer-jobs": "By role: Design & Creative",
  "remote-marketing-jobs": "By role: Marketing & Growth",
  "remote-customer-support-jobs": "By role: Customer Support",

  // Companies & employers
  "top-companies-hiring-remotely": "Companies & employers",
  "fully-remote-companies": "Companies & employers",
  "companies-hiring-remotely-for-beginners": "Companies & employers",

  // Remote work lifestyle
  "remote-work-benefits": "Remote work lifestyle",
  "remote-work-vs-office": "Remote work lifestyle",

  // Remote work concepts & glossary
  "remote-first": "Remote work concepts",
  "distributed-team": "Remote work concepts",
  "async-work": "Remote work concepts",
  "hybrid-work": "Remote work concepts",
  "remote-friendly-company": "Remote work concepts",
  "what-is-a-remote-job": "Remote work concepts",
  "timezone-independent-work": "Remote work concepts",
  "deep-work": "Remote work concepts",
  "remote-culture": "Remote work concepts",
  "remote-communication": "Remote work concepts",
  "virtual-meetings": "Remote work concepts",
  "remote-work-productivity": "Remote work concepts",
  "remote-work-burnout": "Remote work concepts",
  "ergonomic-home-office": "Remote work concepts",
  "digital-nomad": "Remote work concepts",
  "coworking-space": "Remote work concepts",
  "remote-onboarding": "Remote work concepts",
  "remote-work-knowledge-graph": "Remote work concepts",

  // Hiring & interviews
  "what-is-ats": "Hiring & interviews",
  "take-home-assignment": "Hiring & interviews",
  "technical-screening": "Hiring & interviews",
  "remote-job-interview": "Hiring & interviews",
  "new-remote-job-search-tips": "Hiring & interviews",

  // Compensation & global hiring
  "salary-transparency": "Compensation & global hiring",
  "remote-compensation": "Compensation & global hiring",
  "global-hiring": "Compensation & global hiring",
};

/**
 * Convert category label to machine-readable ID (slug)
 */
function getCategoryId(categoryLabel: string | null): string | null {
  if (!categoryLabel) return null;
  
  return categoryLabel
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/**
 * Format date to YYYY-MM-DD
 */
function formatDate(value?: string | Date | null): string | null {
  if (!value) return null;
  
  const d = typeof value === "string" ? new Date(value) : value;
  if (Number.isNaN(d.getTime())) return null;
  
  return d.toISOString().slice(0, 10);
}

/**
 * Get short summary from guide
 * Uses description field, or falls back to first section content trimmed to ~280 chars
 */
function getShortSummary(guide: GuidePage): string {
  // Use description if available
  if (guide.description) {
    return guide.description;
  }
  
  // Fallback to first section content, trimmed to ~280 chars at word boundary
  const firstContent = guide.sections?.[0]?.content;
  if (firstContent) {
    if (firstContent.length <= 280) {
      return firstContent;
    }
    
    // Trim to 280 chars at word boundary
    const trimmed = firstContent.slice(0, 280);
    const lastSpace = trimmed.lastIndexOf(" ");
    return lastSpace > 0 ? trimmed.slice(0, lastSpace) + "..." : trimmed + "...";
  }
  
  return "";
}

export async function GET() {
  try {
    const baseUrl = getSiteUrl();
    
    // Get all guides (all are considered published)
    const guides = allGuides;
    
    // Map guides to LlmGuideSnippet format
    const items: LlmGuideSnippet[] = guides.map((guide) => {
      const categoryLabel = guideCategoryBySlug[guide.slug] ?? null;
      const categoryId = getCategoryId(categoryLabel);
      
      return {
        slug: guide.slug,
        name: guide.title,
        url: `${baseUrl}/guides/${guide.slug}`,
        shortSummary: getShortSummary(guide),
        category: categoryId,
        categoryLabel: categoryLabel,
        lastUpdated: null, // No date fields available in GuidePage structure
        readingTimeMinutes: null, // No reading time field available in GuidePage structure
        tags: guide.related ?? [], // Use related guides as tags
        language: "en",
        type: "guide",
      };
    });
    
    // Sort deterministically: by slug ascending for stable output
    items.sort((a, b) => a.slug.localeCompare(b.slug));
    
    // Get today's date in YYYY-MM-DD format
    const today = new Date().toISOString().slice(0, 10);
    
    const response: LlmGuidesResponse = {
      meta: {
        dataset: "workanywhere-remote-guides",
        version: today,
        generatedAt: new Date().toISOString(),
        itemCount: items.length,
        docsUrl: `${baseUrl}/guides`,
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
    console.error("[llm-remote-guides] Error generating LLM guides response:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

