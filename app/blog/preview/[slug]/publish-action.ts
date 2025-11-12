"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@supabase/supabase-js";

/**
 * Server action to publish an article.
 * Requires CRON_SECRET to be passed (for security).
 */
export async function publishArticle(slug: string, secret: string) {
  const cronSecret = process.env.CRON_SECRET;
  if (!cronSecret || secret !== cronSecret) {
    return { ok: false, error: "Unauthorized" };
  }

  const supabase = createClient(
    process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  );

  const { data, error } = await supabase
    .from("articles")
    .update({
      published: true,
      published_at: new Date().toISOString(),
    })
    .eq("slug", slug)
    .select()
    .single();

  if (error) {
    console.error("[publish-article] Error updating article:", error);
    return { ok: false, error: error.message };
  }

  if (!data) {
    return { ok: false, error: "Article not found" };
  }

  // Revalidate paths
  try {
    revalidatePath("/blog");
    revalidatePath(`/blog/${slug}`);
    revalidatePath("/sitemap-blog");
  } catch (err) {
    console.warn("[publish-article] Failed to revalidate paths:", err);
  }

  return { ok: true, slug: data.slug, published: true };
}

