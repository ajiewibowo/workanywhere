import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import Markdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { remarkHeadingIds } from "@/lib/guides/remarkHeadingIds";
import { remarkInternalLinks } from "@/lib/guides/remarkInternalLinks";
import { getGuide } from "@/lib/guides/getGuide";
import { getAllGuides } from "@/lib/guides/getAllGuides";
import { getRelatedGuides } from "@/lib/guides/getRelatedGuides";
import { GuideHeader } from "@/components/guides/GuideHeader";
import { GuideTOC } from "@/components/guides/GuideTOC";
import { GuideFAQ } from "@/components/guides/GuideFAQ";
import { RelatedGuidesBlock } from "@/components/guides/RelatedGuidesBlock";
import { getSiteUrl } from "@/lib/site";
import { allGuides, guidesBySlug } from "@/data/guides";
import { LegacyGuidePage } from "@/components/guides/LegacyGuidePage";
import { generateGuideSchemas } from "@/lib/seo/generateGuideSchemas";
import GuideStructuredData from "@/components/guides/GuideStructuredData";
import { extractHeadings } from "@/lib/guides/extractHeadings";
import { AdUnit } from "@/app/_components/ads/AdUnit";
import { ADSENSE_SLOTS } from "@/lib/adsense";

export const dynamicParams = false;

export async function generateStaticParams() {
  // Generate params for both legacy JSON guides and MDX guides
  const legacySlugs = allGuides
    .map((guide) => guide.slug)
    .filter((slug): slug is string => typeof slug === "string" && slug.trim() !== "");

  const mdxGuides = await getAllGuides();
  const mdxSlugs = mdxGuides
    .map((guide) => guide.frontmatter.slug)
    .filter((slug): slug is string => typeof slug === "string" && slug.trim() !== "");

  // Combine both, ensuring legacy takes precedence (no duplicates)
  const legacySlugSet = new Set(legacySlugs);
  const uniqueMdxSlugs = mdxSlugs.filter((slug) => !legacySlugSet.has(slug));

  // Merge and ensure all slugs are unique
  const allUniqueSlugs = Array.from(new Set([...legacySlugs, ...uniqueMdxSlugs]));

  return allUniqueSlugs.map((slug) => ({ slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;

  // Check if this is a legacy guide first
  const legacyGuide = guidesBySlug[slug];

  if (legacyGuide) {
    const baseUrl = getSiteUrl();
    const canonicalUrl = `${baseUrl}/guides/${slug}`;

    return {
      title: `${legacyGuide.title} | WorkAnywhere.pro`,
      description: legacyGuide.description,
      alternates: {
        canonical: canonicalUrl,
      },
      openGraph: {
        title: `${legacyGuide.title} | WorkAnywhere.pro`,
        description: legacyGuide.description,
        url: canonicalUrl,
        type: "article",
      },
      twitter: {
        card: "summary_large_image",
        title: legacyGuide.title,
        description: legacyGuide.description,
      },
    };
  }

  // Otherwise, load MDX guide
  const guide = await getGuide(slug);

  if (!guide) {
    return {
      title: "Guide not found | WorkAnywhere.pro",
    };
  }

  const baseUrl = getSiteUrl();
  const canonicalUrl = `${baseUrl}/guides/${slug}`;

  return {
    title: `${guide.frontmatter.title} | WorkAnywhere.pro`,
    description: guide.frontmatter.description,
    alternates: {
      canonical: canonicalUrl,
    },
    openGraph: {
      title: `${guide.frontmatter.title} | WorkAnywhere.pro`,
      description: guide.frontmatter.description,
      url: canonicalUrl,
      type: "article",
      publishedTime: guide.frontmatter.publishedAt,
      modifiedTime: guide.frontmatter.updatedAt,
      siteName: "WorkAnywhere.pro",
    },
    twitter: {
      card: "summary_large_image",
      title: guide.frontmatter.title,
      description: guide.frontmatter.description,
    },
  };
}


export default async function GuidePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  // HYBRID MODEL: Check if this is a legacy JSON guide first
  const legacyGuide = guidesBySlug[slug];

  if (legacyGuide) {
    // Render legacy guide using the old layout
    return <LegacyGuidePage guide={legacyGuide} />;
  }

  // Otherwise, render MDX guide
  const guide = await getGuide(slug);

  if (!guide) {
    notFound();
  }

  // Get related guides based on similarity scoring
  const relatedGuidesData = await getRelatedGuides(slug, 5);
  const relatedGuides = relatedGuidesData.map((g) => ({
    slug: g.frontmatter.slug,
    title: g.frontmatter.title,
    description: g.frontmatter.description,
  }));

  // Extract headings from content for structured data
  const headings = extractHeadings(guide.content);

  // Generate comprehensive structured data schemas
  const schemas = generateGuideSchemas({
    slug: guide.frontmatter.slug,
    title: guide.frontmatter.title,
    description: guide.frontmatter.description,
    publishedAt: guide.frontmatter.publishedAt,
    updatedAt: guide.frontmatter.updatedAt,
    headings,
  });

  return (
    <>
      <GuideStructuredData schemas={schemas} />
      <GuideFAQ
        frontmatter={guide.frontmatter}
        content={guide.content}
      />
      <main className="mx-auto w-full max-w-6xl px-4 py-10 lg:py-16">
        <nav className="mb-6 text-sm text-muted-foreground">
          <Link href="/" className="hover:underline">
            Home
          </Link>
          <span className="mx-1.5">/</span>
          <Link href="/guides" className="hover:underline">
            Guides
          </Link>
          <span className="mx-1.5">/</span>
          <span className="font-medium text-foreground">
            {guide.frontmatter.title}
          </span>
        </nav>

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-[1fr_250px]">
          <article className="prose max-w-none dark:prose-invert">
            <GuideHeader frontmatter={guide.frontmatter} />

            {/* Top banner ad */}
            <AdUnit
              slotId={ADSENSE_SLOTS.GUIDES_TOP}
              layout="responsive"
              className="my-6"
            />

            <RelatedGuidesBlock guides={relatedGuides} />

            <div className="prose prose-lg max-w-none dark:prose-invert [&>h1]:mb-4 [&>h1]:text-3xl [&>h1]:font-semibold [&>h1]:tracking-tight [&>h2]:mb-3 [&>h2]:mt-8 [&>h2]:text-2xl [&>h2]:font-semibold [&>h2]:tracking-tight [&>h2]:scroll-mt-20 [&>h3]:mb-2 [&>h3]:mt-6 [&>h3]:text-xl [&>h3]:font-semibold [&>h3]:scroll-mt-20 [&>p]:mb-4 [&>p]:leading-relaxed [&>ul]:mb-4 [&>ul]:list-disc [&>ul]:pl-6 [&>ul>li]:mb-2 [&>code]:rounded [&>code]:bg-muted [&>code]:px-1 [&>code]:py-0.5 [&>code]:text-sm [&>pre]:mb-4 [&>pre]:rounded-lg [&>pre]:bg-muted [&>pre]:p-4 [&>pre>code]:bg-transparent [&>pre>code]:p-0 [&>blockquote]:border-l-4 [&>blockquote]:border-primary [&>blockquote]:pl-4 [&>blockquote]:italic">
              <Markdown remarkPlugins={[remarkGfm, remarkHeadingIds, remarkInternalLinks]}>
                {guide.content}
              </Markdown>
            </div>

            {/* In-article ad */}
            <AdUnit
              slotId={ADSENSE_SLOTS.GUIDES_IN_ARTICLE}
              layout="in-article"
              className="my-8"
            />

            {guide.frontmatter.keywords && guide.frontmatter.keywords.length > 0 && (
              <section className="mt-12 border-t border-border pt-8">
                <h2 className="mb-4 text-lg font-semibold">Related Topics</h2>
                <div className="flex flex-wrap gap-2">
                  {guide.frontmatter.keywords.map((keyword) => {
                    const slug = keyword.toLowerCase().replace(/\s+/g, "-");
                    return (
                      <Link
                        key={keyword}
                        href={`/guides/${slug}`}
                        className="inline-flex items-center rounded-md border px-3 py-1.5 text-sm hover:bg-accent"
                      >
                        {keyword}
                      </Link>
                    );
                  })}
                </div>
              </section>
            )}
          </article>

          <aside>
            <GuideTOC content={guide.content} />
          </aside>
        </div>
      </main>
    </>
  );
}
