import { createServerClient } from "@/lib/supabase/server";
import Link from "next/link";
import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Remote Work Blog | WorkAnywhere.pro",
  description: "Insights, tips, and guides about remote work, job searching, and career development.",
};

async function getArticles(page = 1, limit = 20) {
  const supabase = createServerClient();

  const from = (page - 1) * limit;
  const to = from + limit - 1;

  const { data, error } = await supabase
    .from("articles")
    .select("slug, title, excerpt, published_at, topic")
    .eq("published", true)
    .not("published_at", "is", null)
    .order("published_at", { ascending: false })
    .range(from, to);

  if (error) {
    console.error("[blog] Error fetching articles:", error);
    return { articles: [], hasMore: false };
  }

  return {
    articles: data || [],
    hasMore: (data?.length || 0) === limit,
  };
}

export default async function BlogPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>;
}) {
  const params = await searchParams;
  const page = Number(params.page) || 1;
  const { articles } = await getArticles(page);

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 md:py-12">
      <h1 className="mb-8 text-3xl font-bold">Remote Work Blog</h1>
      <p className="mb-8 text-muted-foreground">
        Insights, tips, and guides about remote work, job searching, and career development.
      </p>

      {articles.length === 0 ? (
        <div className="py-12 text-center">
          <p className="text-muted-foreground">No articles yet. Check back soon!</p>
        </div>
      ) : (
        <div className="space-y-6">
          {articles.map((article) => (
            <article key={article.slug} className="border-b pb-6 last:border-b-0">
              <Link href={`/blog/${article.slug}`} className="block group">
                <h2 className="mb-2 text-xl font-semibold group-hover:text-primary transition-colors">
                  {article.title}
                </h2>
                {article.excerpt && (
                  <p className="mb-3 text-muted-foreground line-clamp-2">{article.excerpt}</p>
                )}
                <div className="flex items-center gap-4 text-sm text-muted-foreground">
                  {article.topic && (
                    <span className="rounded-full bg-muted px-2 py-1">{article.topic}</span>
                  )}
                  {article.published_at && (
                    <time dateTime={article.published_at}>
                      {new Date(article.published_at).toLocaleDateString("en-US", {
                        year: "numeric",
                        month: "long",
                        day: "numeric",
                      })}
                    </time>
                  )}
                </div>
              </Link>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}

