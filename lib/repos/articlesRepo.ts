import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

export async function getRecentArticles(limit = 5) {
  return supabase
    .from("articles")
    .select("slug, title, content_md")
    .order("published_at", { ascending: false })
    .limit(limit);
}

export async function insertArticle(data: {
  slug: string;
  title: string;
  excerpt: string;
  markdown: string;
  topic: string;
  wordCount: number;
  flesch: number;
  published?: boolean;
  promptTokens?: number;
  completionTokens?: number;
  totalTokens?: number;
  costUsd?: number;
}) {
  const published = data.published ?? false;
  return supabase
    .from("articles")
    .insert([
      {
        slug: data.slug,
        title: data.title,
        excerpt: data.excerpt,
        content_md: data.markdown,
        topic: data.topic,
        published: published,
        flesch: data.flesch,
        word_count: data.wordCount,
        prompt_tokens: data.promptTokens,
        completion_tokens: data.completionTokens,
        total_tokens: data.totalTokens,
        cost_usd: data.costUsd,
        published_at: published ? new Date().toISOString() : null,
      },
    ])
    .select()
    .single();
}

export async function findArticleBySlug(slug: string) {
  return supabase.from("articles").select("*").eq("slug", slug).maybeSingle();
}

export async function getAllPublishedArticles() {
  return supabase
    .from("articles")
    .select("slug, published_at")
    .eq("published", true)
    .not("published_at", "is", null)
    .order("published_at", { ascending: false });
}

