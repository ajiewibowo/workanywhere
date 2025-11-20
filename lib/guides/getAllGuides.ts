import { readdir } from "fs/promises";
import { join } from "path";
import { getGuide, type Guide, type GuideFrontmatter } from "./getGuide";
import { allGuides, type GuidePage } from "@/data/guides";

// Re-export types for convenience
export type { Guide, GuideFrontmatter } from "./getGuide";

/**
 * Get all guides from both MDX and legacy JSON sources
 * Merges them into a single array with proper category assignment
 */
export async function getAllGuides(): Promise<Guide[]> {
  try {
    const guidesDir = join(process.cwd(), "content", "guides");
    const files = await readdir(guidesDir);
    const mdxFiles = files.filter((file) => file.endsWith(".mdx"));

    // Create a set of legacy guide slugs to avoid duplicates
    const legacySlugs = new Set(allGuides.map((g) => g.slug).filter(Boolean));

    // Load MDX guides
    const mdxGuides = await Promise.all(
      mdxFiles.map(async (file) => {
        const slug = file.replace(".mdx", "");
        try {
          const guide = await getGuide(slug);
          return guide;
        } catch (error) {
          console.error(`Error loading MDX guide ${slug}:`, error);
          return null;
        }
      })
    );

    // Filter out invalid MDX guides and those that conflict with legacy
    const validMdxGuides = mdxGuides.filter(
      (guide): guide is Guide =>
        guide !== null &&
        typeof guide.frontmatter.slug === "string" &&
        guide.frontmatter.slug.trim() !== "" &&
        !legacySlugs.has(guide.frontmatter.slug)
    );

    // Convert legacy JSON guides to Guide format with "Legacy Guides" category
    const legacyGuidesConverted: Guide[] = allGuides.map((legacyGuide: GuidePage) => {
      const frontmatter: GuideFrontmatter = {
        title: legacyGuide.title,
        slug: legacyGuide.slug,
        description: legacyGuide.description,
        publishedAt: new Date().toISOString().split("T")[0],
        updatedAt: new Date().toISOString().split("T")[0],
        readingTime: 5,
        category: "Legacy Guides",
      };

      return {
        frontmatter,
        content: "",
      };
    });

    // Merge MDX and legacy guides
    return [...validMdxGuides, ...legacyGuidesConverted];
  } catch (error) {
    console.error("Error reading guides directory:", error);
    return [];
  }
}

