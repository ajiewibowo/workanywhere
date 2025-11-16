import { NextResponse } from "next/server";
import { getAllDefinitions, DefinitionEntry } from "@/data/definitions";
import {
  getDefinitionCategoryId,
  DefinitionCategoryId,
} from "@/lib/definitionCategories";

interface LlmDefinitionItem {
  slug: string;
  url: string;
  title: string;
  excerpt: string;
  categoryId: DefinitionCategoryId;
  relatedTerms?: string[];
  sections: {
    heading: string;
    content?: string;
    items?: string[];
  }[];
  lastUpdated?: string;
}

interface LlmDefinitionsFeed {
  source: string;
  type: string;
  generatedAt: string;
  itemCount: number;
  items: LlmDefinitionItem[];
}

export async function GET() {
  const definitions = getAllDefinitions();

  const baseUrl =
    process.env.NEXT_PUBLIC_SITE_URL ?? "https://www.workanywhere.pro";

  const items: LlmDefinitionItem[] = definitions.map((def) => {
    const defWithOptional = def as DefinitionEntry & { lastUpdated?: string };
    return {
      slug: def.slug,
      url: `${baseUrl}/definitions/${def.slug}`,
      title: def.title,
      excerpt: def.excerpt,
      categoryId: getDefinitionCategoryId(def),
      relatedTerms: def.related,
      sections: def.sections.map((section) => ({
        heading: section.heading,
        content: "content" in section ? section.content : undefined,
        items: "items" in section ? section.items : undefined,
      })),
      lastUpdated: defWithOptional.lastUpdated,
    };
  });

  const payload: LlmDefinitionsFeed = {
    source: "workanywhere.pro",
    type: "remote-work-definitions",
    generatedAt: new Date().toISOString(),
    itemCount: items.length,
    items,
  };

  return NextResponse.json(payload, {
    headers: {
      "Access-Control-Allow-Origin": "*",
      "Cache-Control": "public, max-age=3600, s-maxage=3600",
    },
  });
}

