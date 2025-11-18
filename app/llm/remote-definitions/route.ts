import { NextResponse } from "next/server";
import { getAllDefinitions, DefinitionEntry } from "@/data/definitions";
import {
  getDefinitionCategoryId,
  DEFINITION_CATEGORIES,
  DefinitionCategoryId,
} from "@/lib/definitionCategories";

export type LlmDefinitionsResponse = {
  meta: {
    dataset: string;
    version: string;
    generatedAt: string;
    itemCount: number;
    docsUrl: string;
  };
  items: LlmDefinitionSnippet[];
};

export type LlmDefinitionSnippet = {
  slug: string;
  name: string;
  url: string;
  shortSummary: string;
  category: string;
  categoryLabel: string;
  lastUpdated: string | null;
  aliases: string[];
  language: string;
  type: string;
};

export const revalidate = 3600; // 1 jam
export const runtime = "nodejs";

function getCategoryLabel(categoryId: DefinitionCategoryId): string {
  const category = DEFINITION_CATEGORIES.find((cat) => cat.id === categoryId);
  return category?.label ?? categoryId;
}

function formatDate(date: string | undefined | null): string | null {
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

function getShortSummary(def: DefinitionEntry): string {
  // Use excerpt if available
  if (def.excerpt) {
    return def.excerpt;
  }
  
  // Fallback to first section content, trimmed to ~240 chars at word boundary
  const firstContent = def.sections?.[0]?.content;
  if (firstContent) {
    if (firstContent.length <= 240) {
      return firstContent;
    }
    
    // Trim to 240 chars at word boundary
    const trimmed = firstContent.slice(0, 240);
    const lastSpace = trimmed.lastIndexOf(" ");
    return lastSpace > 0 ? trimmed.slice(0, lastSpace) + "..." : trimmed + "...";
  }
  
  return "";
}

export async function GET() {
  try {
    const definitions = getAllDefinitions();
    
    const baseUrl =
      process.env.NEXT_PUBLIC_SITE_URL ?? "https://www.workanywhere.pro";
    
    const items: LlmDefinitionSnippet[] = definitions.map((def) => {
      const defWithOptional = def as DefinitionEntry & { lastUpdated?: string };
      const categoryId = getDefinitionCategoryId(def);
      
      return {
        slug: def.slug,
        name: def.title,
        url: `${baseUrl}/definitions/${def.slug}`,
        shortSummary: getShortSummary(def),
        category: categoryId,
        categoryLabel: getCategoryLabel(categoryId),
        lastUpdated: formatDate(defWithOptional.lastUpdated),
        aliases: [], // No aliases field in DefinitionEntry
        language: "en",
        type: "definition",
      };
    });
    
    // Sort by slug ascending for stable output
    items.sort((a, b) => a.slug.localeCompare(b.slug));
    
    // Get today's date in YYYY-MM-DD format
    const today = new Date().toISOString().slice(0, 10);
    
    const response: LlmDefinitionsResponse = {
      meta: {
        dataset: "workanywhere-remote-definitions",
        version: today,
        generatedAt: new Date().toISOString(),
        itemCount: items.length,
        docsUrl: "https://www.workanywhere.pro/definitions",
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
    console.error("Error generating LLM remote definitions:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

