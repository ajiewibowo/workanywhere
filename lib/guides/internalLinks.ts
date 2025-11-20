import { getAllGuides } from "./getAllGuides";
import { getDefinitionsBySlugs } from "@/data/definitions";

/**
 * Resolve internal links for keywords
 * Returns links to guides, glossary terms, or job categories
 */
export async function resolveInternalLinks(keywords: string[]): Promise<
  Array<{
    keyword: string;
    url: string;
    type: "guide" | "glossary" | "category";
  }>
> {
  const links: Array<{
    keyword: string;
    url: string;
    type: "guide" | "glossary" | "category";
  }> = [];

  // Get all guides to check for matches
  const guides = await getAllGuides();

  for (const keyword of keywords) {
    // Check if keyword matches a guide slug
    const guideMatch = guides.find(
      (guide) =>
        guide.frontmatter.slug === keyword ||
        guide.frontmatter.slug.includes(keyword) ||
        guide.frontmatter.title.toLowerCase().includes(keyword.toLowerCase())
    );

    if (guideMatch) {
      links.push({
        keyword,
        url: `/guides/${guideMatch.frontmatter.slug}`,
        type: "guide",
      });
      continue;
    }

    // Check if keyword matches a glossary term
    const definitions = getDefinitionsBySlugs([keyword]);
    if (definitions.length > 0) {
      links.push({
        keyword,
        url: `/definitions/${keyword}`,
        type: "glossary",
      });
      continue;
    }

    // Check if keyword matches a job category
    // You can enhance this by checking against your job categories
    const categorySlug = keyword.toLowerCase().replace(/\s+/g, "-");
    links.push({
      keyword,
      url: `/jobs/category/${categorySlug}`,
      type: "category",
    });
  }

  return links;
}

/**
 * Process markdown content and add internal links for keywords
 */
export function processInternalLinks(
  content: string,
  keywords: string[]
): string {
  let processedContent = content;

  // Create a map of keywords to their URLs (simplified - you'd use resolveInternalLinks in practice)
  const keywordMap = new Map<string, string>();

  for (const keyword of keywords) {
    // Simple slug generation
    const slug = keyword.toLowerCase().replace(/\s+/g, "-");
    keywordMap.set(keyword.toLowerCase(), slug);
  }

  // Replace keywords with links (simple implementation)
  // In production, you'd want more sophisticated matching
  for (const [keyword, slug] of keywordMap.entries()) {
    const regex = new RegExp(`\\b${keyword}\\b`, "gi");
    processedContent = processedContent.replace(
      regex,
      (match) => `[${match}](/guides/${slug})`
    );
  }

  return processedContent;
}

