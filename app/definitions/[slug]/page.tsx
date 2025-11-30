import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getDefinitionBySlug, getAllDefinitions } from "@/data/definitions";
import { definitionGuidesMap } from "@/lib/definitionGuides";
import { getGuidesBySlugs } from "@/lib/guides";
import { getDefinitionCategoryId } from "@/lib/definitionCategories";
import {
  TermTooltipProvider,
  RemoteTerm,
} from "@/components/knowledge/TermTooltip";
import { AdUnit } from "@/app/_components/ads/AdUnit";
import { ADSENSE_SLOTS } from "@/lib/adsense";
import { getCanonical } from "@/lib/seo/canonical";
import { Breadcrumbs } from "@/lib/seo/breadcrumbs";
import { buildMetadata } from "@/lib/seo/metadata";

type DefinitionParams = Promise<{ slug: string }>;

export async function generateStaticParams() {
  return getAllDefinitions().map((d) => ({ slug: d.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: DefinitionParams;
}): Promise<Metadata> {
  const { slug } = await params;
  const def = getDefinitionBySlug(slug);
  if (!def) {
    return buildMetadata("definition", {
      title: "Definition not found | WorkAnywhere.pro",
      description: "The definition you're looking for may not exist or has been removed.",
      pathname: `/definitions/${slug}`,
    });
  }

  return buildMetadata("definition", {
    title: `${def.title} | Remote Work Definitions | WorkAnywhere.pro`,
    description: def.excerpt,
    pathname: `/definitions/${def.slug}`,
  });
}

export default async function DefinitionPage({
  params,
}: {
  params: DefinitionParams;
}) {
  const { slug } = await params;
  const def = getDefinitionBySlug(slug);
  if (!def) {
    notFound();
  }

  // Get related guides for this definition
  const relatedGuideSlugs = definitionGuidesMap[def.slug] || [];
  const relatedGuides = getGuidesBySlugs(relatedGuideSlugs);

  const baseUrl = "https://www.workanywhere.pro";
  const definitionUrl = `${baseUrl}/definitions/${def.slug}`;
  const categoryId = getDefinitionCategoryId(def);

  // Build term summaries for related terms
  const allDefinitions = getAllDefinitions();
  const relatedTermSummaries = (def.related ?? [])
    .map((slug) => {
      const relatedDef = allDefinitions.find((d) => d.slug === slug);
      if (!relatedDef) return null;
      return {
        slug: relatedDef.slug,
        title: relatedDef.title,
        excerpt: relatedDef.excerpt,
        url: `${baseUrl}/definitions/${relatedDef.slug}`,
      };
    })
    .filter((term): term is NonNullable<typeof term> => term !== null);

  // JSON-LD Schema: DefinedTerm
  const definedTermSchema = {
    "@context": "https://schema.org",
    "@type": "DefinedTerm",
    name: def.title,
    termCode: def.slug,
    url: definitionUrl,
    description: def.excerpt ?? (def.sections?.[0]?.content ?? undefined),
    inDefinedTermSet: `${baseUrl}/definitions`,
    creator: {
      "@type": "Organization",
      name: "WorkAnywhere.pro",
      url: baseUrl,
    },
    ...(categoryId && {
      category: categoryId,
    }),
    ...(def.related && def.related.length > 0 && {
      sameAs: def.related.map((relatedSlug) => `${baseUrl}/definitions/${relatedSlug}`),
    }),
  };

  // JSON-LD Schema: WebPage
  const definitionWebPageSchema = {
    "@context": "https://schema.org",
    "@type": "WebPage",
    name: `${def.title} — Remote Work Definition`,
    url: definitionUrl,
    description: def.excerpt ?? (def.sections?.[0]?.content ?? undefined),
    isPartOf: {
      "@type": "WebSite",
      name: "WorkAnywhere",
      url: baseUrl,
    },
    inLanguage: "en",
    mainEntity: {
      "@type": "DefinedTerm",
      "@id": definitionUrl,
    },
  };

  return (
    <main className="mx-auto w-full max-w-4xl px-4 py-10 lg:py-16">
      <script
        type="application/ld+json"
        suppressHydrationWarning
        dangerouslySetInnerHTML={{ __html: JSON.stringify(definitionWebPageSchema) }}
      />
      <script
        type="application/ld+json"
        suppressHydrationWarning
        dangerouslySetInnerHTML={{ __html: JSON.stringify(definedTermSchema) }}
      />
      <Breadcrumbs
        segments={[
          { label: "Home", href: "/" },
          { label: "Definitions", href: "/definitions" },
          { label: def.title, href: `/definitions/${def.slug}` },
        ]}
      />

      <h1 className="mb-3 text-3xl font-semibold tracking-tight">{def.title}</h1>
      <p className="mb-8 text-muted-foreground">{def.excerpt}</p>

      {/* Top banner ad */}
      <AdUnit
        slotId={ADSENSE_SLOTS.DEFINITIONS_TOP}
        layout="responsive"
        className="my-6"
      />

      {def.sections.map((sec, idx) => (
        <section key={idx} className="mb-8">
          <h2 className="mb-2 text-xl font-semibold">{sec.heading}</h2>

          {sec.content && (
            <p className="mb-3 text-muted-foreground">{sec.content}</p>
          )}

          {sec.items && (
            <ul className="ml-6 list-disc space-y-1">
              {sec.items.map((item, i) => (
                <li key={i}>{item}</li>
              ))}
            </ul>
          )}

          {/* In-article ad after the middle section */}
          {idx === Math.floor(def.sections.length / 2) - 1 && (
            <AdUnit
              slotId={ADSENSE_SLOTS.DEFINITIONS_IN_ARTICLE}
              layout="in-article"
              className="my-8"
            />
          )}
        </section>
      ))}

      {def.related && def.related.length > 0 && (
        <TermTooltipProvider terms={relatedTermSummaries}>
          <section className="mt-10 border-t pt-6">
            <h2 className="mb-3 text-lg font-semibold">Related Terms</h2>
            <ul className="ml-4 list-disc">
              {def.related.map((term) => (
                <li key={term}>
                  <RemoteTerm slug={term}>
                    {term.replace(/-/g, " ")}
                  </RemoteTerm>
                </li>
              ))}
            </ul>
          </section>
        </TermTooltipProvider>
      )}

      {relatedGuides.length > 0 && (
        <section className="mt-12 border-t border-border pt-8">
          <h2 className="mb-4 text-lg font-semibold">Related Guides</h2>
          <ul className="space-y-3">
            {relatedGuides.map((guide) => (
              <li key={guide.slug}>
                <Link
                  href={`/guides/${guide.slug}`}
                  className="font-medium hover:underline"
                >
                  {guide.title}
                </Link>
                {guide.description && (
                  <p className="text-sm text-muted-foreground">
                    {guide.description}
                  </p>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}
    </main>
  );
}
