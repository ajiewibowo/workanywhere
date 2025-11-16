// /app/guides/[slug]/page.tsx
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { allGuides, guidesBySlug, type GuidePage } from "@/data/guides";
import {
  PeopleAlsoViewedCompanies,
  type PeopleAlsoViewedCompany,
} from "@/components/companies/people-also-viewed";
import { guideDefinitionsMap } from "@/lib/guideDefinitions";
import { getDefinitionsBySlugs, type DefinitionEntry } from "@/data/definitions";

// Emoji helper for headings
function getEmojiForHeading(heading: string): string {
  const h = heading.toLowerCase();

  if (h.includes("why")) return "💡";
  if (h.includes("benefit")) return "✨";
  if (h.includes("how")) return "🧭";
  if (h.includes("where") || h.includes("find")) return "🔎";
  if (h.includes("companies") || h.includes("company")) return "🏢";
  if (h.includes("jobs") || h.includes("roles")) return "💼";
  if (h.includes("remote")) return "🌍";

  return "•";
}

// Types for semi-dynamic content
type SimpleCompany = {
  name: string;
  slug: string;
  description: string;
  openRolesLabel: string;
  logoUrl?: string | null;
  domain?: string | null;
};

type SearchLink = {
  label: string;
  href: string;
};

// Default companies for internal linking
const defaultCompanies: SimpleCompany[] = [
  {
    name: "Remote",
    slug: "remote",
    description:
      "Remote provides a platform for managing global teams with payroll, taxes, and compliance.",
    openRolesLabel: "182 open roles",
    domain: "remote.com",
  },
  {
    name: "Vercel",
    slug: "vercel",
    description:
      "Vercel is the platform for frontend developers, providing the speed and reliability to innovate at scale.",
    openRolesLabel: "86 open roles",
    domain: "vercel.com",
  },
  {
    name: "Perplexity",
    slug: "perplexity-ai",
    description:
      "Perplexity builds AI-powered tools for smarter information retrieval and knowledge assistance.",
    openRolesLabel: "66 open roles",
    domain: "perplexity.ai",
  },
  {
    name: "Obsidian Security",
    slug: "obsidian",
    description:
      "Obsidian Security provides a comprehensive SaaS security platform to protect business-critical applications by detecting and responding to threats.",
    openRolesLabel: "33 open roles",
    domain: "obsidiansecurity.com",
  },
  {
    name: "Mercor",
    slug: "mercor",
    description:
      "Mercor helps companies hire vetted remote engineers from around the world.",
    openRolesLabel: "31 open roles",
    domain: "mercor.com",
  },
  {
    name: "Proxify AB",
    slug: "proxify-ab",
    description:
      "Proxify AB connects businesses with skilled remote developers for long-term engagements.",
    openRolesLabel: "11 open roles",
    domain: "proxify.io",
  },
];

// Guide-specific company mappings
const guideCompaniesBySlug: Record<string, SimpleCompany[]> = {
  "remote-software-engineer-jobs": [
    defaultCompanies[0], // Remote
    defaultCompanies[1], // Vercel
    defaultCompanies[2], // Perplexity
    defaultCompanies[4], // Mercor
  ],
  "remote-data-analyst-jobs": [
    defaultCompanies[0],
    defaultCompanies[2],
    defaultCompanies[3],
    defaultCompanies[4],
  ],
  "remote-product-designer-jobs": [
    defaultCompanies[0],
    defaultCompanies[1],
    defaultCompanies[3],
    defaultCompanies[5],
  ],
  "remote-marketing-jobs": [
    defaultCompanies[0],
    defaultCompanies[2],
    defaultCompanies[5],
  ],
  "remote-customer-support-jobs": [
    defaultCompanies[0],
    defaultCompanies[5],
    defaultCompanies[3],
  ],
};

function getCompaniesForGuide(slug: string): SimpleCompany[] {
  return guideCompaniesBySlug[slug] ?? defaultCompanies;
}

// Default search links for internal linking
const defaultSearchLinks: SearchLink[] = [
  {
    label: "Remote software engineer jobs",
    href: "/guides/remote-software-engineer-jobs",
  },
  {
    label: "Remote product designer jobs",
    href: "/guides/remote-product-designer-jobs",
  },
  {
    label: "Remote data analyst jobs",
    href: "/guides/remote-data-analyst-jobs",
  },
];

// Guide-specific search link mappings
const guideSearchLinksBySlug: Record<string, SearchLink[]> = {
  "remote-software-engineer-jobs": [
    {
      label: "Remote product designer jobs",
      href: "/guides/remote-product-designer-jobs",
    },
    {
      label: "Remote data analyst jobs",
      href: "/guides/remote-data-analyst-jobs",
    },
    {
      label: "Remote job search tips",
      href: "/guides/remote-job-search-tips",
    },
  ],
  "remote-product-designer-jobs": [
    {
      label: "Remote software engineer jobs",
      href: "/guides/remote-software-engineer-jobs",
    },
    {
      label: "Remote marketing jobs",
      href: "/guides/remote-marketing-jobs",
    },
    {
      label: "Remote job search tips",
      href: "/guides/remote-job-search-tips",
    },
  ],
  "remote-data-analyst-jobs": [
    {
      label: "Remote software engineer jobs",
      href: "/guides/remote-software-engineer-jobs",
    },
    {
      label: "Best remote job boards",
      href: "/guides/best-remote-job-boards",
    },
    {
      label: "How to find remote jobs",
      href: "/guides/how-to-find-remote-jobs",
    },
  ],
  "best-remote-job-boards": defaultSearchLinks,
  "how-to-find-remote-jobs": defaultSearchLinks,
  "remote-job-search-tips": defaultSearchLinks,
};

function getSearchLinksForGuide(slug: string): SearchLink[] {
  return guideSearchLinksBySlug[slug] ?? defaultSearchLinks;
}

// Hero image configuration
type GuideHero = {
  src: string;
  alt: string;
};

const guideHeroBySlug: Record<string, GuideHero> = {
  "best-remote-job-boards": {
    src: "/guides/heroes/best-remote-job-boards.webp",
    alt: "Illustration representing top remote job boards."
  },
  "what-is-a-remote-job-board": {
    src: "/guides/heroes/what-is-a-remote-job-board.webp",
    alt: "Visual concept explaining remote job boards."
  },
  "how-remote-job-boards-work": {
    src: "/guides/heroes/how-remote-job-boards-work.webp",
    alt: "Diagram showing how remote job boards function."
  },
  "ai-powered-job-boards": {
    src: "/guides/heroes/ai-powered-job-boards.webp",
    alt: "AI-driven technology illustration for job boards."
  },
  "remote-job-board-comparison": {
    src: "/guides/heroes/remote-job-board-comparison.webp",
    alt: "Comparison chart for different job board platforms."
  },
  "how-to-find-remote-jobs": {
    src: "/guides/heroes/how-to-find-remote-jobs.webp",
    alt: "Illustration of searching for remote jobs online."
  },
  "remote-job-search-tips": {
    src: "/guides/heroes/remote-job-search-tips.webp",
    alt: "Checklist and tips for better job searching."
  },
  "how-to-land-your-first-remote-job": {
    src: "/guides/heroes/how-to-land-your-first-remote-job.webp",
    alt: "Guidance for landing a first remote job."
  },
  "how-to-avoid-remote-job-scams": {
    src: "/guides/heroes/how-to-avoid-remote-job-scams.webp",
    alt: "Security and fraud prevention illustration."
  },
  "best-time-to-apply-for-remote-jobs": {
    src: "/guides/heroes/best-time-to-apply-for-remote-jobs.webp",
    alt: "Calendar and timing concept for job applications."
  },
  "remote-software-engineer-jobs": {
    src: "/guides/heroes/remote-software-engineer-jobs.webp",
    alt: "Software engineering remote work illustration."
  },
  "remote-product-designer-jobs": {
    src: "/guides/heroes/remote-product-designer-jobs.webp",
    alt: "Product design and UI/UX workspace illustration."
  },
  "remote-marketing-jobs": {
    src: "/guides/heroes/remote-marketing-jobs.webp",
    alt: "Marketing analytics and campaign visuals."
  },
  "remote-customer-support-jobs": {
    src: "/guides/heroes/remote-customer-support-jobs.webp",
    alt: "Customer support and help desk workflow visualization."
  },
  "remote-data-analyst-jobs": {
    src: "/guides/heroes/remote-data-analyst-jobs.webp",
    alt: "Data analytics charts and dashboards."
  },
  "top-companies-hiring-remotely": {
    src: "/guides/heroes/top-companies-hiring-remotely.webp",
    alt: "Top remote-friendly companies illustration."
  },
  "fully-remote-companies": {
    src: "/guides/heroes/fully-remote-companies.webp",
    alt: "100% remote companies global illustration."
  },
  "companies-hiring-remotely-for-beginners": {
    src: "/guides/heroes/companies-hiring-remotely-for-beginners.webp",
    alt: "Beginner-friendly companies offering remote roles."
  },
  "remote-work-benefits": {
    src: "/guides/heroes/remote-work-benefits.webp",
    alt: "Lifestyle benefits of remote work illustration."
  },
  "remote-work-vs-office": {
    src: "/guides/heroes/remote-work-vs-office.webp",
    alt: "Comparison between remote work and office work."
  }
};

function getHeroForGuide(slug: string): GuideHero | null {
  return guideHeroBySlug[slug] ?? null;
}

// Next.js 16: params is a Promise and must be awaited.
export const dynamicParams = false;

export async function generateStaticParams() {
  return allGuides.map((guide) => ({ slug: guide.slug }));
}

export async function generateMetadata(
  { params }: { params: Promise<{ slug: string }> }
): Promise<Metadata> {
  const { slug } = await params;
  const guide = guidesBySlug[slug];

  if (!guide) {
    return {
      title: "Guide not found | WorkAnywhere.pro",
    };
  }

  const baseUrl = "https://www.workanywhere.pro";

  return {
    title: `${guide.title} | WorkAnywhere.pro`,
    description: guide.description,
    alternates: {
      canonical: `${baseUrl}/guides/${guide.slug}`,
    },
    openGraph: {
      title: `${guide.title} | WorkAnywhere.pro`,
      description: guide.description,
      url: `${baseUrl}/guides/${guide.slug}`,
      type: "article",
    },
  };
}

function GuideContent({ guide }: { guide: GuidePage }) {
  const relatedGuides: GuidePage[] = guide.related
    .map((slug) => guidesBySlug[slug])
    .filter(Boolean);

  const outlineSections = guide.sections.slice(0, 4);
  const companies = getCompaniesForGuide(guide.slug);
  const searchLinks = getSearchLinksForGuide(guide.slug);
  const hero = getHeroForGuide(guide.slug);

  // Get related definitions for this guide
  const relatedDefinitionSlugs = guideDefinitionsMap[guide.slug];
  let relatedDefinitions: DefinitionEntry[] = [];
  if (relatedDefinitionSlugs && relatedDefinitionSlugs.length > 0) {
    relatedDefinitions = getDefinitionsBySlugs(relatedDefinitionSlugs);
  }

  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-10 lg:py-16">
      <nav className="mb-6 text-sm text-muted-foreground">
        <Link href="/" className="hover:underline">
          Home
        </Link>
        <span className="mx-1.5">/</span>
        <Link href="/guides" className="hover:underline">
          Guides
        </Link>
        <span className="mx-1.5">/</span>
        <span className="font-medium text-foreground">{guide.title}</span>
      </nav>

      <article className="prose max-w-none dark:prose-invert">
        <header className="mb-6">
          <h1 className="mb-2 text-3xl font-semibold tracking-tight">
            {guide.title}
          </h1>
          <p className="text-base text-muted-foreground">
            {guide.description}
          </p>
        </header>

        {hero && (
          <div className="mb-8 overflow-hidden rounded-xl border bg-muted/20">
            <Image
              src={hero.src}
              alt={hero.alt}
              width={1600}
              height={900}
              className="h-auto w-full object-cover"
              sizes="(min-width: 1024px) 768px, 100vw"
              priority={false}
            />
          </div>
        )}

        {outlineSections.length > 0 && (
          <section className="mb-8 rounded-lg border bg-muted/40 p-4">
            <h2 className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              In this guide, you&apos;ll learn about:
            </h2>
            <ul className="list-disc space-y-1 pl-5 text-sm text-muted-foreground">
              {outlineSections.map((section) => (
                <li key={section.heading}>
                  <span className="mr-1">
                    {getEmojiForHeading(section.heading)}
                  </span>
                  {section.heading}
                </li>
              ))}
            </ul>
          </section>
        )}

        {guide.sections.map((section) => (
          <section key={section.heading} className="mb-6">
            <h2 className="mb-2 text-xl font-semibold tracking-tight">
              <span className="mr-1">
                {getEmojiForHeading(section.heading)}
              </span>
              {section.heading}
            </h2>
            {section.content && (
              <p className="leading-relaxed">
                {section.content}
              </p>
            )}
            {section.items && section.items.length > 0 && (
              <ul className="mt-2 list-disc space-y-1 pl-5">
                {section.items.map((item, idx) => (
                  <li key={idx} className="leading-relaxed">
                    {item}
                  </li>
                ))}
              </ul>
            )}
          </section>
        ))}

        <section className="mt-8 rounded-xl border bg-card p-4">
          <h2 className="mb-2 text-lg font-semibold">
            Browse remote jobs on WorkAnywhere.pro
          </h2>
          <p className="mb-3 text-sm text-muted-foreground">
            Ready to put this guide into action? Explore curated remote roles and find your next opportunity.
          </p>
          <Link
            href="/"
            className="inline-flex items-center rounded-md border px-3 py-1.5 text-sm font-medium hover:bg-accent"
          >
            View Remote Jobs
          </Link>
        </section>

        <PeopleAlsoViewedCompanies
          companies={companies}
          subtitle="Use these as a starting point to research remote-friendly employers and see what they're hiring for."
        />

        {searchLinks.length > 0 && (
          <section className="mt-6 rounded-xl border bg-card p-4">
            <h2 className="mb-2 text-lg font-semibold">
              Popular remote job searches
            </h2>
            <p className="mb-3 text-sm text-muted-foreground">
              Explore other guides that match common remote career paths.
            </p>
            <ul className="grid gap-2 text-sm">
              {searchLinks.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className="inline-flex items-center justify-between rounded-md border px-3 py-2 hover:bg-accent"
                  >
                    <span>{item.label}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}

        {relatedGuides.length > 0 && (
          <section className="mt-8">
            <h2 className="mb-3 text-lg font-semibold">
              Related guides
            </h2>
            <ul className="grid gap-2 text-sm">
              {relatedGuides.map((related) => (
                <li key={related.slug}>
                  <Link
                    href={`/guides/${related.slug}`}
                    className="inline-flex items-center justify-between rounded-md border px-3 py-2 hover:bg-accent"
                  >
                    <span className="font-medium">{related.title}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}

        {relatedDefinitions.length > 0 && (
          <section className="mt-12 border-t border-border pt-8">
            <h2 className="mb-4 text-lg font-semibold">
              Related definitions
            </h2>
            <ul className="space-y-3">
              {relatedDefinitions.map((def) => (
                <li key={def.slug}>
                  <Link
                    href={`/definitions/${def.slug}`}
                    className="font-medium hover:underline"
                  >
                    {def.title}
                  </Link>
                  {def.excerpt && (
                    <p className="text-sm text-muted-foreground">
                      {def.excerpt}
                    </p>
                  )}
                </li>
              ))}
            </ul>
          </section>
        )}
      </article>
    </main>
  );
}

export default async function GuidePage(
  { params }: { params: Promise<{ slug: string }> }
) {
  const { slug } = await params;
  const guide = guidesBySlug[slug];

  if (!guide) {
    notFound();
  }

  return <GuideContent guide={guide} />;
}
