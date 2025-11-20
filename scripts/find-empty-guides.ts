import fs from "fs/promises";
import path from "path";
import matter from "gray-matter";

function analyzeGuideContent(content: string): { isEmpty: boolean; reason: string } {
  // Normalize line endings
  const normalized = content.replace(/\r\n/g, "\n");

  // Split into lines
  const lines = normalized.split("\n");

  // Separate headings from body content
  const headings: string[] = [];
  const bodyLines: string[] = [];

  for (let rawLine of lines) {
    const line = rawLine.trim();
    if (!line) continue;

    // Check if it's a heading
    if (/^#{1,6}\s+/.test(line)) {
      headings.push(line);
      continue;
    }

    // Skip MDX/JS block comments on a single line
    if (/^\{\s*\/\*.*\*\/\s*\}$/.test(line)) continue;

    // Skip HTML comments
    if (/^<!--.*-->$/.test(line)) continue;

    // Skip obvious placeholder phrases
    if (/todo/i.test(line) && line.length < 60) continue;
    if (/coming soon/i.test(line)) continue;
    if (/write your guide here/i.test(line)) continue;

    bodyLines.push(line);
  }

  const bodyContent = bodyLines.join(" ");
  const bodyCharCount = bodyContent.length;
  const bodyLineCount = bodyLines.length;

  // If there are only headings and no body content, it's empty
  if (headings.length > 0 && bodyLineCount === 0) {
    return {
      isEmpty: true,
      reason: `Only headings, no body content (${headings.length} headings)`,
    };
  }

  // Heuristics: treat as empty/placeholder if:
  // - After filtering, fewer than 3 meaningful body lines AND
  // - And total chars < 300
  if (bodyLineCount < 3 && bodyCharCount < 300) {
    return {
      isEmpty: true,
      reason: `Very little content (${bodyLineCount} lines, ${bodyCharCount} chars)`,
    };
  }

  // Also treat as empty if it only contains bullets with no real sentences
  const hasSentenceLike =
    /[.!?]\s/.test(bodyContent) ||  // sentence punctuation
    /\w{6,}\s+\w{6,}/.test(bodyContent); // at least two "longish" words

  if (!hasSentenceLike && bodyCharCount < 400) {
    return {
      isEmpty: true,
      reason: `No sentence-like content (${bodyCharCount} chars)`,
    };
  }

  return { isEmpty: false, reason: "" };
}

async function main() {
  const root = process.cwd();
  const guidesDir = path.join(root, "content", "guides");
  const files = await fs.readdir(guidesDir);
  const mdxFiles = files.filter((f) => f.endsWith(".mdx"));

  console.log(`📚 Found ${mdxFiles.length} MDX guides\n`);

  const emptyGuides: {
    filename: string;
    slug: string;
    title?: string;
    reason: string;
  }[] = [];

  for (const filename of mdxFiles) {
    const filePath = path.join(guidesDir, filename);
    const raw = await fs.readFile(filePath, "utf8");
    const parsed = matter(raw);
    const data = parsed.data as Record<string, any>;
    const content = parsed.content || "";

    const slug = filename.replace(/\.mdx$/, "");
    const title =
      typeof data.title === "string" ? data.title.trim() : undefined;

    const analysis = analyzeGuideContent(content);

    if (analysis.isEmpty) {
      emptyGuides.push({
        filename,
        slug,
        title,
        reason: analysis.reason,
      });
    }
  }

  if (emptyGuides.length === 0) {
    console.log("✅ No empty/placeholder guides detected.");
    return;
  }

  console.log("⚠️  Empty / placeholder guides detected:\n");

  for (const g of emptyGuides) {
    console.log(
      `- ${g.filename}  (slug: ${g.slug}${
        g.title ? `, title: "${g.title}"` : ""
      })  → ${g.reason}`
    );
  }

  console.log("\n============================================================");
  console.log(`Total empty/placeholder guides: ${emptyGuides.length}`);
  console.log("============================================================\n");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
