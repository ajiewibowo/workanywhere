/**
 * Script to fix broken descriptions in MDX guides
 *
 * Usage: npx tsx scripts/fix-guide-descriptions.ts
 *
 * This script:
 * - Reads all .mdx files in content/guides
 * - Detects broken descriptions (">-", empty, or too short)
 * - Infers a new description from the first meaningful paragraph of the content
 * - Updates the description in frontmatter
 * - Writes the file back to disk
 */

import fs from "fs/promises";
import path from "path";
import matter from "gray-matter";

/**
 * Check if a description needs to be fixed
 */
function needsFix(description: string): boolean {
  if (!description) return true;

  const trimmed = description.trim();

  // Values that clearly look broken
  const brokenTokens = [">-", ">", "-", '""', "''"];

  if (brokenTokens.includes(trimmed)) return true;

  // Very short descriptions are probably bad (e.g. just 1–3 words)
  if (trimmed.length < 20) return true;

  return false;
}

/**
 * Infer a description from the MDX content body
 */
function inferDescriptionFromContent(
  content: string,
  title?: string
): string | null {
  // Split by double newlines to get paragraphs/blocks
  const blocks = content
    .split(/\n{2,}/)
    .map((b) => b.trim())
    .filter(Boolean);

  if (blocks.length === 0) return null;

  for (const block of blocks) {
    let text = block;

    // Skip headings like "# Title", "## Subtitle"
    if (/^#{1,6}\s+/.test(text)) {
      continue;
    }

    // Skip very short lines
    if (text.length < 40) {
      continue;
    }

    // Remove leading markdown bullets / blockquotes if any
    text = text.replace(/^[-*+]\s+/, "");
    text = text.replace(/^>\s+/, "");

    // Remove inline markdown formatting (bold, italic, links, etc.)
    text = text.replace(/\*\*([^*]+)\*\*/g, "$1"); // **bold**
    text = text.replace(/\*([^*]+)\*/g, "$1"); // *italic*
    text = text.replace(/__([^_]+)__/g, "$1"); // __bold__
    text = text.replace(/_([^_]+)_/g, "$1"); // _italic_
    text = text.replace(/\[([^\]]+)\]\([^)]+\)/g, "$1"); // [text](url)
    text = text.replace(/`([^`]+)`/g, "$1"); // `code`

    // Sometimes the first line repeats the title; if so, skip it
    if (title) {
      const normalizedTitle = title.toLowerCase().replace(/\W+/g, " ").trim();
      const normalizedBlock = text
        .toLowerCase()
        .replace(/\W+/g, " ")
        .trim();

      if (normalizedBlock.startsWith(normalizedTitle)) {
        continue;
      }
    }

    // Truncate to ~200 chars, end at word boundary
    const maxLen = 220;
    let result = text;
    if (result.length > maxLen) {
      result = result.slice(0, maxLen);
      const lastSpace = result.lastIndexOf(" ");
      if (lastSpace > 80) {
        result = result.slice(0, lastSpace);
      }
      result += "…";
    }

    return result;
  }

  return null;
}

async function main() {
  const root = process.cwd();
  const guidesDir = path.join(root, "content", "guides");
  const files = await fs.readdir(guidesDir);

  const mdxFiles = files.filter((f) => f.endsWith(".mdx"));

  console.log(`\n📚 Found ${mdxFiles.length} MDX guides\n`);

  let updated = 0;
  let skipped = 0;
  let errors = 0;

  for (const filename of mdxFiles) {
    const filePath = path.join(guidesDir, filename);

    try {
      const raw = await fs.readFile(filePath, "utf8");
      const parsed = matter(raw);
      const data = parsed.data as Record<string, any>;
      const content = parsed.content;

      const slug = filename.replace(/\.mdx$/, "");
      const title = typeof data.title === "string" ? data.title : undefined;
      const currentDescription =
        typeof data.description === "string" ? data.description.trim() : "";

      // Decide if description is "broken"
      if (!needsFix(currentDescription)) {
        // No change needed
        skipped++;
        continue;
      }

      const inferred = inferDescriptionFromContent(content, title);

      if (!inferred) {
        console.warn(
          `⚠️  Could not infer description for ${filename}, leaving as is`
        );
        errors++;
        continue;
      }

      data.description = inferred;

      const next = matter.stringify(content, data);
      await fs.writeFile(filePath, next, "utf8");

      updated++;
      console.log(`✅ ${filename}`);
      console.log(`   "${inferred.slice(0, 80)}${inferred.length > 80 ? '...' : ''}"\n`);
    } catch (error) {
      console.error(`❌ Error processing ${filename}:`, error);
      errors++;
    }
  }

  console.log("============================================================");
  console.log("📊 Summary:");
  console.log(`   ✅ Updated: ${updated}`);
  console.log(`   ⚪ Unchanged: ${skipped}`);
  console.log(`   ❌ Errors: ${errors}`);
  console.log(`   📄 Total: ${mdxFiles.length}`);
  console.log("============================================================\n");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
