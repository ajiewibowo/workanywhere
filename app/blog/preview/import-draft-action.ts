"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server-admin";
import { postDiscord } from "@/lib/discord";
import { computeTextQuality } from "@/lib/content/textQuality";

type Args = {
  draftId: string;
  topic: string;
  slug: string;
  markdown: string;
};

function extractTitle(md: string, fallback: string) {
  const m = md.match(/^#\s+(.+)\n?/);
  const t = m?.[1]?.trim();
  return (t && t.length > 0 ? t : fallback).slice(0, 180);
}

function extractExcerpt(md: string) {
  const body = md.replace(/^#.*\n/, "");
  const first = body.split("\n").find(l => l.trim()) || "";
  return first.replace(/[#*_`>\[\]()]/g, "").trim().slice(0, 200);
}

export async function importDraftAction({ draftId, topic, slug, markdown }: Args) {
  if (!draftId || !topic || !slug || !markdown?.trim()) {
    throw new Error("Missing required fields");
  }

  const supa = createClient();

  // Metrics (wordCount & flesch)
  const { wordCount, flesch } = computeTextQuality(markdown);

  const title = extractTitle(markdown, slug.replace(/-/g, " "));
  const excerpt = extractExcerpt(markdown);

  // Insert article (unpublished)
  const { error: insErr } = await supa.from("articles").insert({
    slug,
    title,
    excerpt,
    content_md: markdown,
    topic,
    word_count: wordCount,
    flesch,
    published: false,
  });
  if (insErr) throw new Error(`Insert failed: ${insErr.message}`);

  // Mark draft as imported
  await supa.from("article_drafts").update({ status: "imported" }).eq("id", draftId);

  // Revalidate preview pages
  revalidatePath("/blog");
  revalidatePath("/blog/preview");
  revalidatePath(`/blog/preview/${slug}`);

  // Discord (best-effort)
  await postDiscord(process.env.DISCORD_WEBHOOK_AI_ARTICLES,
    `📥 Imported article\n• Topic: **${topic}**\n• Slug: ${slug}\n• WordCount: ${wordCount}\n• Flesch: ${flesch}`);

  return { ok: true, slug };
}
