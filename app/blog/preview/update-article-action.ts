"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server-admin";
import { postDiscord } from "@/lib/discord";
import { computeTextQuality } from "@/lib/content/textQuality";

type Args = {
  slug: string;
  markdown: string;
  title?: string | null;
};

export async function updateArticleAction({ slug, markdown, title }: Args) {
  if (!slug || !markdown?.trim()) throw new Error("Missing slug/markdown");

  const supa = createClient();
  const { wordCount, flesch } = computeTextQuality(markdown);

  // derive title if provided null/undefined
  const finalTitle =
    title && title.trim().length > 0
      ? title!.trim().slice(0, 180)
      : (markdown.match(/^#\s+(.+)/)?.[1]?.trim()?.slice(0, 180) ??
        slug.replace(/-/g, " "));

  const excerpt =
    markdown
      .replace(/^#.*\n/, "")
      .split("\n")
      .find((l) => l.trim())
      ?.replace(/[#*_`>\[\]()]/g, "")
      .trim()
      .slice(0, 200) ?? null;

  const { error } = await supa
    .from("articles")
    .update({
      title: finalTitle,
      excerpt,
      content_md: markdown,
      word_count: wordCount,
      flesch,
    })
    .eq("slug", slug)
    .eq("published", false);

  if (error) throw new Error(error.message);

  revalidatePath("/blog");
  revalidatePath("/blog/preview");
  revalidatePath(`/blog/preview/${slug}`);

  await postDiscord(
    process.env.DISCORD_WEBHOOK_AI_ARTICLES,
    `✏️ Edited draft\n• Slug: ${slug}\n• WordCount: ${wordCount}\n• Flesch: ${flesch}`
  );

  return { ok: true, slug, wordCount, flesch };
}
