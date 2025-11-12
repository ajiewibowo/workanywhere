import { NextResponse } from "next/server";
import { getDraftBySlug, updateDraft } from "@/lib/repos/articleDraftsRepo";
import { insertArticle } from "@/lib/repos/articlesRepo";
import { wordCount, fleschReadingEase } from "@/lib/content/textQuality";
import { postDiscord } from "@/lib/discord";
import { isAuthorized } from "@/app/api/cron/_helpers";
import { revalidatePath } from "next/cache";

export const runtime = "nodejs";

function extractTitleFromMarkdown(markdown: string): string {
  // Try to extract title from first H1
  const h1Match = markdown.match(/^#\s+(.+)$/m);
  if (h1Match) {
    return h1Match[1].trim();
  }

  // Fallback: use first line or first 60 chars
  const firstLine = markdown.split("\n")[0].trim();
  if (firstLine && firstLine.length <= 100) {
    return firstLine.replace(/^#+\s*/, "");
  }

  return markdown.substring(0, 60).trim() + "...";
}

function extractExcerptFromMarkdown(markdown: string): string {
  // Remove code blocks and headers
  let text = markdown
    .replace(/```[\s\S]*?```/g, "")
    .replace(/^#+\s+.+$/gm, "")
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .trim();

  // Get first paragraph or first 160 chars
  const paragraphs = text.split(/\n\n+/);
  const firstPara = paragraphs.find((p) => p.trim().length > 50);

  if (firstPara) {
    return firstPara.substring(0, 160).trim() + (firstPara.length > 160 ? "..." : "");
  }

  return text.substring(0, 160).trim() + (text.length > 160 ? "..." : "");
}

export async function POST(req: Request) {
  // Auth: use isAuthorized(req) with the same secret used by other cron routes
  if (!isAuthorized(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const { draftId, topic, slug, markdown } = body;

    if (!draftId || !topic || !slug || !markdown) {
      return NextResponse.json(
        { error: "Missing required fields: draftId, topic, slug, markdown" },
        { status: 400 }
      );
    }

    // Extract title and excerpt
    const title = extractTitleFromMarkdown(markdown);
    const excerpt = extractExcerptFromMarkdown(markdown);

    // Calculate metrics
    const word_count = wordCount(markdown);
    const flesch = fleschReadingEase(markdown);

    // Insert into articles table (published=false)
    const { data: article, error: insertError } = await insertArticle({
      slug,
      title,
      excerpt,
      markdown,
      topic,
      wordCount: word_count,
      flesch,
      published: false,
    });

    if (insertError || !article) {
      console.error("[import-draft] Insert error:", insertError);
      return NextResponse.json(
        {
          error: "Failed to insert article",
          details: insertError,
        },
        { status: 500 }
      );
    }

    // Update draft status to 'imported'
    await updateDraft(slug, {
      status: "imported",
    });

    // Revalidate paths
    revalidatePath("/blog");
    revalidatePath("/blog/preview");
    revalidatePath(`/blog/preview/${slug}`);

    // Discord notification
    const discordMessage = `📥 Imported article: **${title}**\nSlug: ${slug}\nWord Count: ${word_count} | Flesch: ${flesch.toFixed(1)}`;
    await postDiscord(process.env.DISCORD_WEBHOOK_AI_ARTICLES, discordMessage);

    return NextResponse.json({ ok: true, slug });
  } catch (error: any) {
    console.error("[import-draft] Error:", error);
    return NextResponse.json(
      {
        ok: false,
        error: error.message || "Unknown error",
      },
      { status: 500 }
    );
  }
}

