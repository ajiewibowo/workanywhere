import { createClient } from "@supabase/supabase-js";
import Link from "next/link";
import { Metadata } from "next";
import { getAllDrafts } from "@/lib/repos/articleDraftsRepo";
import DraftsTable from "./drafts-table";

export const metadata: Metadata = {
  title: "Article Preview | WorkAnywhere.pro",
  description: "Preview and manage AI-generated articles",
  robots: "noindex, nofollow",
};

async function getArticles(searchQuery?: string) {
  const supabase = createClient(
    process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  );

  let query = supabase
    .from("articles")
    .select("slug, title, topic, published, word_count, flesch, created_at")
    .order("created_at", { ascending: false })
    .limit(20);

  if (searchQuery) {
    const q = searchQuery.toLowerCase();
    query = query.or(`title.ilike.%${q}%,topic.ilike.%${q}%`);
  }

  const { data, error } = await query;

  if (error) {
    console.error("[blog-preview] Error fetching articles:", error);
    return { articles: [] };
  }

  return { articles: data || [] };
}

async function getDrafts(searchQuery?: string) {
  const { data, error } = await getAllDrafts();

  if (error) {
    console.error("[blog-preview] Error fetching drafts:", error);
    return { drafts: [] };
  }

  let drafts = (data || []).filter(
    (d) => d.status === "draft" || d.status === "ready_for_gpt5"
  );

  if (searchQuery) {
    const q = searchQuery.toLowerCase();
    drafts = drafts.filter(
      (d) =>
        d.topic?.toLowerCase().includes(q) ||
        d.slug?.toLowerCase().includes(q)
    );
  }

  return { drafts };
}

export default async function PreviewIndexPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; tab?: string }>;
}) {
  const params = await searchParams;
  const activeTab = params.tab || "articles";
  const { articles } = await getArticles(params.q);
  const { drafts } = await getDrafts(params.q);

  const getStatusBadge = (published: boolean | null) => {
    if (published) {
      return <span className="rounded-full bg-green-500/20 px-2 py-1 text-xs text-green-700 dark:text-green-400">Published</span>;
    }
    return <span className="rounded-full bg-yellow-500/20 px-2 py-1 text-xs text-yellow-700 dark:text-yellow-400">Draft</span>;
  };


  return (
    <div className="mx-auto max-w-6xl px-4 py-8 md:py-12">
      <div className="mb-8">
        <h1 className="mb-2 text-3xl font-bold">Article Preview</h1>
        <p className="text-muted-foreground">
          Review and manage AI-generated articles before publishing.
        </p>
      </div>

      {/* Tabs */}
      <div className="mb-6 flex gap-2 border-b">
        <Link
          href={`/blog/preview${params.q ? `?q=${encodeURIComponent(params.q)}` : ""}`}
          className={`px-4 py-2 text-sm font-medium transition-colors ${
            activeTab === "articles"
              ? "border-b-2 border-primary text-primary"
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          Articles
        </Link>
        <Link
          href={`/blog/preview?tab=drafts${params.q ? `&q=${encodeURIComponent(params.q)}` : ""}`}
          className={`px-4 py-2 text-sm font-medium transition-colors ${
            activeTab === "drafts"
              ? "border-b-2 border-primary text-primary"
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          Drafts (AI)
        </Link>
      </div>

      {/* Search */}
      <div className="mb-6">
        <form method="get" className="flex gap-2">
          <input
            type="text"
            name="q"
            placeholder="Search by title or topic..."
            defaultValue={params.q}
            className="flex-1 rounded-md border bg-background px-4 py-2"
          />
          {activeTab === "drafts" && (
            <input type="hidden" name="tab" value="drafts" />
          )}
          <button
            type="submit"
            className="rounded-md bg-primary px-4 py-2 text-primary-foreground hover:bg-primary/90"
          >
            Search
          </button>
        </form>
      </div>

      {/* Articles Table */}
      {activeTab === "articles" && (
        <>
          {articles.length === 0 ? (
            <div className="py-12 text-center">
              <p className="text-muted-foreground">No articles found.</p>
            </div>
          ) : (
            <div className="overflow-x-auto rounded-lg border">
              <table className="w-full">
                <thead className="border-b bg-muted/50">
                  <tr>
                    <th className="px-4 py-3 text-left text-sm font-medium">Title</th>
                    <th className="px-4 py-3 text-left text-sm font-medium">Topic</th>
                    <th className="px-4 py-3 text-left text-sm font-medium">Status</th>
                    <th className="px-4 py-3 text-left text-sm font-medium">Word Count</th>
                    <th className="px-4 py-3 text-left text-sm font-medium">Flesch</th>
                    <th className="px-4 py-3 text-left text-sm font-medium">Created</th>
                  </tr>
                </thead>
                <tbody>
                  {articles.map((article) => (
                    <tr key={article.slug} className="border-b hover:bg-muted/30">
                      <td className="px-4 py-3">
                        <Link
                          href={`/blog/preview/${article.slug}`}
                          className="font-medium text-primary hover:underline"
                        >
                          {article.title}
                        </Link>
                      </td>
                      <td className="px-4 py-3 text-sm">{article.topic || "N/A"}</td>
                      <td className="px-4 py-3">{getStatusBadge(article.published)}</td>
                      <td className="px-4 py-3 text-sm">{article.word_count || "N/A"}</td>
                      <td className="px-4 py-3 text-sm">
                        {article.flesch ? article.flesch.toFixed(1) : "N/A"}
                      </td>
                      <td className="px-4 py-3 text-sm">
                        {article.created_at
                          ? new Date(article.created_at).toLocaleDateString()
                          : "N/A"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}

      {/* Drafts Table */}
      {activeTab === "drafts" && (
        <>
          {drafts.length === 0 ? (
            <div className="py-12 text-center">
              <p className="text-muted-foreground">No drafts found.</p>
            </div>
          ) : (
            <DraftsTable drafts={drafts} />
          )}
        </>
      )}
    </div>
  );
}


