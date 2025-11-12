import { createClient } from "@supabase/supabase-js";
import Markdown from "react-markdown";
import { Metadata } from "next";
import Link from "next/link";
import { PublishButton } from "./publish-button";
import EditInline from "./EditInline";

async function getArticleBySlug(slug: string) {
  const supabase = createClient(
    process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  );
  return supabase.from("articles").select("*").eq("slug", slug).maybeSingle();
}

async function getDraftBySlug(slug: string) {
  const supabase = createClient(
    process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  );
  return supabase.from("article_drafts").select("*").eq("slug", slug).maybeSingle();
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const { data } = await getArticleBySlug(slug);
  return {
    title: data?.title ? `Preview: ${data.title}` : "Article Preview",
    description: data?.excerpt,
    robots: "noindex, nofollow",
  };
}

export default async function PreviewPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const { data } = await getArticleBySlug(slug);

  if (!data) {
    // Check if this is an imported draft
    const { data: draft } = await getDraftBySlug(slug);

    if (draft && draft.status === 'imported') {
      return (
        <div className="mx-auto max-w-4xl px-4 py-16 text-center">
          <h1 className="text-2xl font-semibold">Article Imported</h1>
          <p className="mt-2 text-muted-foreground">
            This article was imported and saved. You can find it in the Articles tab.
          </p>
          <div className="mt-4 flex gap-2 justify-center">
            <Link href="/blog/preview" className="text-primary hover:underline">
              ← Back to Drafts
            </Link>
            <span className="text-muted-foreground">·</span>
            <Link href="/blog" className="text-primary hover:underline">
              View Articles →
            </Link>
          </div>
        </div>
      );
    }

    return (
      <div className="mx-auto max-w-4xl px-4 py-16 text-center">
        <h1 className="text-2xl font-semibold">Article not found</h1>
        <p className="mt-2 text-muted-foreground">
          The article you&apos;re looking for doesn&apos;t exist.
        </p>
        <Link href="/blog" className="mt-4 text-primary hover:underline">
          ← Back to Blog
        </Link>
      </div>
    );
  }

  const status = data.published ? "published" : data.published_at ? "failed" : "draft";
  const statusColor =
    status === "published"
      ? "bg-green-500/20 text-green-700 dark:text-green-400"
      : status === "failed"
      ? "bg-red-500/20 text-red-700 dark:text-red-400"
      : "bg-yellow-500/20 text-yellow-700 dark:text-yellow-400";

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 md:py-12">
      {/* Preview Header */}
      <div className="mb-8 rounded-lg border bg-muted/50 p-4">
        <div className="mb-4 flex items-center justify-between">
          <h1 className="text-2xl font-bold">{data.title}</h1>
          <span className={`rounded-full px-3 py-1 text-sm font-medium ${statusColor}`}>
            {status.toUpperCase()}
          </span>
        </div>

        {/* Article Info */}
        <div className="grid grid-cols-2 gap-4 text-sm md:grid-cols-4 lg:grid-cols-6">
          <div>
            <span className="text-muted-foreground">Topic:</span>
            <p className="font-medium">{data.topic || "N/A"}</p>
          </div>
          <div>
            <span className="text-muted-foreground">Word Count:</span>
            <p className="font-medium">{data.word_count || "N/A"}</p>
          </div>
          <div>
            <span className="text-muted-foreground">Flesch Score:</span>
            <p className="font-medium">{data.flesch ? data.flesch.toFixed(1) : "N/A"}</p>
          </div>
          <div>
            <span className="text-muted-foreground">Tokens:</span>
            <p className="font-medium">
              {data.total_tokens ? `${data.total_tokens.toLocaleString()}` : "N/A"}
            </p>
          </div>
          <div>
            <span className="text-muted-foreground">Cost:</span>
            <p className="font-medium">
              {data.cost_usd ? `$${data.cost_usd.toFixed(4)}` : "N/A"}
            </p>
          </div>
          <div>
            <span className="text-muted-foreground">Published:</span>
            <p className="font-medium">
              {data.published_at
                ? new Date(data.published_at).toLocaleDateString()
                : "Not published"}
            </p>
          </div>
        </div>

        {/* Publish Button */}
        {!data.published && (
          <div className="mt-4">
            <PublishButton
              slug={slug}
              secret={process.env.CRON_SECRET || ""}
            />
          </div>
        )}

        {data.published && (
          <div className="mt-4">
            <Link
              href={`/blog/${slug}`}
              className="inline-block rounded-md bg-primary px-4 py-2 text-primary-foreground hover:bg-primary/90"
            >
              View Published Article →
            </Link>
          </div>
        )}
      </div>

      {/* Inline Editor (only for unpublished articles) */}
      {!data.published && (
        <div className="mt-6">
          <h3 className="text-lg mb-2 font-semibold">Inline Editor</h3>
          <EditInline
            slug={data.slug}
            initialTitle={data.title}
            initialMarkdown={data.content_md ?? ""}
          />
        </div>
      )}

      {/* Article Content */}
      <article className="prose prose-invert prose-lg max-w-none mt-6">
        {data.excerpt && (
          <div className="mb-6 rounded-lg border-l-4 border-primary bg-muted/30 p-4">
            <p className="text-lg font-medium italic">{data.excerpt}</p>
          </div>
        )}
        <Markdown>{data.content_md}</Markdown>
      </article>
    </div>
  );
}

