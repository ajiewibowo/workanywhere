import { findArticleBySlug } from "@/lib/repos/articlesRepo";
import Markdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { Metadata } from "next";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const { data } = await findArticleBySlug(slug);
  const siteUrl =
    process.env.NEXT_PUBLIC_SITE_URL || "https://www.workanywhere.pro";
  const canonicalUrl = `${siteUrl}/blog/${slug}`;
  return {
    title: data?.title || "Remote Work Insights",
    description: data?.excerpt,
    alternates: {
      canonical: canonicalUrl,
    },
    openGraph: {
      title: data?.title,
      description: data?.excerpt,
      url: canonicalUrl,
      type: "article",
      siteName: "WorkAnywhere.pro",
      images: [
        `${siteUrl}/api/og/blog?title=${encodeURIComponent(
          data?.title || ""
        )}`,
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: data?.title,
      description: data?.excerpt,
    },
  };
}

export default async function Page({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const { data } = await findArticleBySlug(slug);
  if (!data)
    return (
      <div className="mx-auto max-w-4xl px-4 py-16 text-center">
        <h1 className="text-2xl font-semibold">Article not found</h1>
        <p className="mt-2 text-muted-foreground">
          The article you&apos;re looking for doesn&apos;t exist.
        </p>
      </div>
    );
  return (
    <article className="mx-auto max-w-4xl px-4 py-8 md:py-12">
      <div className="prose prose-invert prose-lg max-w-none">
        <Markdown
          className="prose prose-invert max-w-none leading-relaxed [&>p]:mb-6"
          remarkPlugins={[remarkGfm]}
        >
          {data.content_md}
        </Markdown>
      </div>
    </article>
  );
}

