import { readFile } from "fs/promises";
import { join } from "path";
import matter from "gray-matter";

export interface GuideFrontmatter {
  title: string;
  slug: string;
  description: string;
  publishedAt: string;
  updatedAt: string;
  readingTime: number;
  keywords?: string[];
  category: string;
}

export interface Guide {
  frontmatter: GuideFrontmatter;
  content: string;
}

/**
 * Validates and normalizes frontmatter, ensuring all required fields exist
 */
function validateFrontmatter(
  frontmatter: Record<string, unknown>,
  slug: string
): GuideFrontmatter {
  // Required fields
  const title = frontmatter.title;
  const description = frontmatter.description;

  if (!title || typeof title !== "string") {
    throw new Error(`Guide ${slug}: missing or invalid 'title' field in frontmatter`);
  }

  if (!description || typeof description !== "string") {
    throw new Error(`Guide ${slug}: missing or invalid 'description' field in frontmatter`);
  }

  // Slug: use frontmatter slug if present, otherwise fall back to filename slug
  const guidSlug = frontmatter.slug && typeof frontmatter.slug === "string"
    ? frontmatter.slug
    : slug;

  // Dates: default to today if missing
  const now = new Date().toISOString().split("T")[0]; // YYYY-MM-DD format
  const publishedAt = frontmatter.publishedAt && typeof frontmatter.publishedAt === "string"
    ? frontmatter.publishedAt
    : now;

  const updatedAt = frontmatter.updatedAt && typeof frontmatter.updatedAt === "string"
    ? frontmatter.updatedAt
    : publishedAt; // Default to publishedAt if not specified

  // Reading time: calculate from content length if missing
  let readingTime: number;
  if (frontmatter.readingTime && typeof frontmatter.readingTime === "number") {
    readingTime = frontmatter.readingTime;
  } else {
    // Estimate: ~200 words per minute
    readingTime = 5; // Default fallback
  }

  // Keywords: optional array
  const keywords = Array.isArray(frontmatter.keywords)
    ? (frontmatter.keywords as string[])
    : undefined;

  // Category: optional field, defaults to "General Guides"
  const category = frontmatter.category;
  const safeCategory =
    typeof category === "string" && category.trim().length > 0
      ? category.trim()
      : "General Guides";

  return {
    title,
    slug: guidSlug,
    description,
    publishedAt,
    updatedAt,
    readingTime,
    keywords,
    category: safeCategory,
  };
}

/**
 * Get a single guide by slug
 */
export async function getGuide(slug: string): Promise<Guide | null> {
  try {
    const filePath = join(process.cwd(), "content", "guides", `${slug}.mdx`);
    const fileContent = await readFile(filePath, "utf-8");

    // Use gray-matter to properly parse YAML frontmatter (including multiline syntax like >-)
    const parsed = matter(fileContent);
    const rawFrontmatter = parsed.data as Record<string, unknown>;
    const body = parsed.content;

    // Validate and normalize frontmatter
    const frontmatter = validateFrontmatter(rawFrontmatter, slug);

    return {
      frontmatter,
      content: body,
    };
  } catch (error) {
    console.error(`Error reading guide ${slug}:`, error);
    return null;
  }
}

