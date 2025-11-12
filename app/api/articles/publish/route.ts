import { NextResponse } from "next/server";
import { isAuthorized } from "@/app/api/cron/_helpers";
import { createClient } from "@supabase/supabase-js";
import { revalidatePath } from "next/cache";

export const runtime = "nodejs";

/**
 * Publish Article Endpoint
 * 
 * Updates article status to published=true and sets published_at timestamp.
 * Requires authentication via secret.
 */
export async function POST(req: Request) {
  if (!isAuthorized(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const slug = searchParams.get("slug");

  if (!slug) {
    return NextResponse.json({ error: "Slug parameter required" }, { status: 400 });
  }

  const supabase = createClient(
    process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  );

  // Update article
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
    return NextResponse.json(
      { error: "Failed to publish article", details: error.message },
      { status: 500 }
    );
  }

  if (!data) {
    return NextResponse.json({ error: "Article not found" }, { status: 404 });
  }

  // Revalidate paths
  try {
    revalidatePath("/blog");
    revalidatePath(`/blog/${slug}`);
    revalidatePath("/sitemap-blog");
  } catch (err) {
    console.warn("[publish-article] Failed to revalidate paths:", err);
  }

  // Ping sitemap to regenerate
  try {
    const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://www.workanywhere.pro";
    await fetch(`${siteUrl}/sitemap-blog`, { cache: "no-store" }).catch(() => {
      // Ignore errors, sitemap will regenerate on next request
    });
  } catch (err) {
    console.warn("[publish-article] Failed to ping sitemap:", err);
  }

  return NextResponse.json({
    ok: true,
    slug: data.slug,
    published: true,
    published_at: data.published_at,
  });
}

