import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { allGuides, guidesBySlug } from "@/data/guides";
import { getAllGuides } from "@/lib/guides/getAllGuides";
import GuidesIndexClient from "./GuidesIndexClient";

const baseUrl = "https://www.workanywhere.pro";

export const metadata: Metadata = {
  title: "Remote Work Guides | WorkAnywhere.pro",
  description:
    "Curated guides on finding remote jobs, using remote job boards, preparing for remote roles, and exploring remote-friendly companies.",
  alternates: {
    canonical: `${baseUrl}/guides`,
  },
};

const guideCategoryBySlug: Record<string, string> = {
  // Job board / discovery fundamentals
  "best-remote-job-boards": "Job boards & platforms",
  "what-is-a-remote-job-board": "Job boards & platforms",
  "how-remote-job-boards-work": "Job boards & platforms",
  "ai-powered-job-boards": "Job boards & platforms",
  "remote-job-board-comparison": "Job boards & platforms",

  // Job search fundamentals
  "how-to-find-remote-jobs": "Job search fundamentals",
  "remote-job-search-tips": "Job search fundamentals",
  "how-to-land-your-first-remote-job": "Job search fundamentals",
  "how-to-avoid-remote-job-scams": "Job search fundamentals",
  "best-time-to-apply-for-remote-jobs": "Job search fundamentals",

  // By role / career path
  "remote-software-engineer-jobs": "By role: Engineering & Tech",
  "remote-data-analyst-jobs": "By role: Engineering & Tech",
  "remote-product-designer-jobs": "By role: Design & Creative",
  "remote-marketing-jobs": "By role: Marketing & Growth",
  "remote-customer-support-jobs": "By role: Customer Support",

  // Companies & employers
  "top-companies-hiring-remotely": "Companies & employers",
  "fully-remote-companies": "Companies & employers",
  "companies-hiring-remotely-for-beginners": "Companies & employers",

  // Remote work lifestyle
  "remote-work-benefits": "Remote work lifestyle",
  "remote-work-vs-office": "Remote work lifestyle",

  // Remote work concepts & glossary
  "remote-first": "Remote work concepts",
  "distributed-team": "Remote work concepts",
  "async-work": "Remote work concepts",
  "hybrid-work": "Remote work concepts",
  "remote-friendly-company": "Remote work concepts",
  "what-is-a-remote-job": "Remote work concepts",
  "timezone-independent-work": "Remote work concepts",
  "deep-work": "Remote work concepts",
  "remote-culture": "Remote work concepts",
  "remote-communication": "Remote work concepts",
  "virtual-meetings": "Remote work concepts",
  "remote-work-productivity": "Remote work concepts",
  "remote-work-burnout": "Remote work concepts",
  "ergonomic-home-office": "Remote work concepts",
  "digital-nomad": "Remote work concepts",
  "coworking-space": "Remote work concepts",
  "remote-onboarding": "Remote work concepts",
  "remote-work-knowledge-graph": "Remote work concepts",

  // Hiring & interviews
  "what-is-ats": "Hiring & interviews",
  "take-home-assignment": "Hiring & interviews",
  "technical-screening": "Hiring & interviews",
  "remote-job-interview": "Hiring & interviews",
  "new-remote-job-search-tips": "Hiring & interviews",

  // Compensation & global hiring
  "salary-transparency": "Compensation & global hiring",
  "remote-compensation": "Compensation & global hiring",
  "global-hiring": "Compensation & global hiring",
};

const categoryOrder = [
  "Job search fundamentals",
  "Job boards & platforms",
  "By role: Engineering & Tech",
  "By role: Design & Creative",
  "By role: Marketing & Growth",
  "By role: Customer Support",
  "Companies & employers",
  "Remote work lifestyle",
  "Remote work concepts",
  "Hiring & interviews",
  "Compensation & global hiring",
];

const categoryIconByCategory: Record<string, string> = {
  "Job search fundamentals": "🔍",
  "Job boards & platforms": "🗂️",
  "By role: Engineering & Tech": "💻",
  "By role: Design & Creative": "🎨",
  "By role: Marketing & Growth": "📈",
  "By role: Customer Support": "💬",
  "Companies & employers": "🏢",
  "Remote work lifestyle": "🌍",
  "Remote work concepts": "📖",
  "Hiring & interviews": "🎯",
  "Compensation & global hiring": "💰",
  "Other guides": "📚",
};

function getCategoryIcon(category: string): string {
  return categoryIconByCategory[category] ?? "📚";
}

type FeaturedGuide = {
  slug: string;
  imageSrc: string;
  imageAlt: string;
  badge?: string;
};

const featuredGuidesConfig: FeaturedGuide[] = [
  {
    slug: "best-remote-job-boards",
    imageSrc: "/guides/heroes/best-remote-job-boards.webp",
    imageAlt: "Illustration representing top remote job boards.",
    badge: "Start here",
  },
  {
    slug: "how-to-find-remote-jobs",
    imageSrc: "/guides/heroes/how-to-find-remote-jobs.webp",
    imageAlt: "Illustration of searching for remote jobs online.",
    badge: "Job search 101",
  },
  {
    slug: "remote-software-engineer-jobs",
    imageSrc: "/guides/heroes/remote-software-engineer-jobs.webp",
    imageAlt: "Remote software engineer working on code.",
    badge: "For engineers",
  },
];

function getFeaturedGuides() {
  return featuredGuidesConfig
    .map((item) => {
      const guide = guidesBySlug[item.slug];
      if (!guide) return null;

      return {
        ...item,
        title: guide.title,
        description: guide.description,
      };
    })
    .filter(Boolean) as Array<
    FeaturedGuide & { title: string; description: string }
  >;
}

// Standalone guide pages (MDX) that aren't in the JSON data
type StandaloneGuide = {
  slug: string;
  title: string;
  description: string;
  createdAt?: Date;
};

const standaloneGuides: StandaloneGuide[] = [
  {
    slug: "remote-work-knowledge-graph",
    title: "What Is the Remote Work Knowledge Graph? (And Why Modern Teams Need It)",
    description:
      "The WorkAnywhere Knowledge Graph is a structured, curated dataset of remote-work concepts, definitions, and operational frameworks—built so modern teams and tools can speak a shared language.",
    createdAt: new Date(), // Set to today for NEW badge
  },
];

function isNewGuide(createdAt?: Date): boolean {
  if (!createdAt) return false;
  const daysSinceCreation =
    (Date.now() - createdAt.getTime()) / (1000 * 60 * 60 * 24);
  return daysSinceCreation <= 14;
}

function groupGuidesByCategory() {
  const groups = new Map<string, typeof allGuides>();

  for (const guide of allGuides) {
    const category = guideCategoryBySlug[guide.slug] ?? "Other guides";
    if (!groups.has(category)) {
      groups.set(category, []);
    }
    groups.get(category)!.push(guide);
  }

  // Add standalone guides to appropriate categories
  for (const standalone of standaloneGuides) {
    const category =
      guideCategoryBySlug[standalone.slug] ?? "Other guides";
    if (!groups.has(category)) {
      groups.set(category, []);
    }
    // Create a GuidePage-like object for standalone guides
    const guideLike = {
      slug: standalone.slug,
      title: standalone.title,
      description: standalone.description,
      sections: [],
      related: [],
    };
    groups.get(category)!.push(guideLike as typeof allGuides[0]);
  }

  // Order by categoryOrder, then any remaining categories
  const ordered: { category: string; guides: typeof allGuides }[] = [];

  for (const cat of categoryOrder) {
    const guides = groups.get(cat);
    if (guides && guides.length) {
      ordered.push({ category: cat, guides });
      groups.delete(cat);
    }
  }

  for (const [category, guides] of groups.entries()) {
    ordered.push({ category, guides });
  }

  return ordered;
}

export default async function GuidesIndexPage() {
  const grouped = groupGuidesByCategory();
  const featured = getFeaturedGuides();

  // Fetch all MDX guides
  const allMdxGuides = await getAllGuides();

  // Sort by updatedAt (desc), fallback to publishedAt, fallback to title
  const sortedMdxGuides = allMdxGuides.sort((a, b) => {
    const dateA = a.frontmatter.updatedAt || a.frontmatter.publishedAt || "";
    const dateB = b.frontmatter.updatedAt || b.frontmatter.publishedAt || "";

    if (dateA && dateB) {
      return new Date(dateB).getTime() - new Date(dateA).getTime();
    }

    // Fallback to alphabetical by title
    return a.frontmatter.title.localeCompare(b.frontmatter.title);
  });

  return (
    <main className="mx-auto w-full max-w-5xl px-4 py-10 lg:py-16">
      <nav className="mb-6 text-sm text-muted-foreground">
        <Link href="/" className="hover:underline">
          Home
        </Link>
        <span className="mx-1.5">/</span>
        <span className="font-medium text-foreground">Guides</span>
      </nav>

      <header className="mb-8">
        <h1 className="mb-3 text-3xl font-semibold tracking-tight">
          Remote Work Guides
        </h1>
        <p className="max-w-2xl text-base text-muted-foreground">
          Deep-dive guides on remote job search, remote-friendly companies, and
          building a sustainable remote career.
        </p>
        <div className="mt-4 flex flex-wrap gap-2 text-sm">
          <Link
            href="/"
            className="inline-flex items-center rounded-md border px-3 py-1.5 hover:bg-accent"
          >
            Browse remote jobs
          </Link>
          <Link
            href="/companies"
            className="inline-flex items-center rounded-md border px-3 py-1.5 hover:bg-accent"
          >
            Explore companies
          </Link>
        </div>
      </header>

      {featured.length > 0 && (
        <section className="mb-10">
          <h2 className="mb-3 text-lg font-semibold">Featured guides</h2>
          <div className="grid gap-4 md:grid-cols-3">
            {featured.map((item) => (
              <Link
                key={item.slug}
                href={`/guides/${item.slug}`}
                className="group overflow-hidden rounded-xl border bg-card transition hover:bg-accent/40"
              >
                <div className="relative h-40 w-full overflow-hidden">
                  <Image
                    src={item.imageSrc}
                    alt={item.imageAlt}
                    fill
                    sizes="(min-width: 1024px) 33vw, 100vw"
                    className="object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/60 via-black/10 to-transparent" />
                  {item.badge && (
                    <span className="absolute left-3 top-3 rounded-full bg-black/60 px-2 py-0.5 text-xs font-medium text-white">
                      {item.badge}
                    </span>
                  )}
                </div>
                <div className="p-4">
                  <h3 className="mb-1 text-sm font-semibold group-hover:underline">
                    {item.title}
                  </h3>
                  <p className="text-xs text-muted-foreground line-clamp-3">
                    {item.description}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      <div className="space-y-8">
        {grouped.map(({ category, guides }) => (
          <section key={category}>
            <h2 className="mb-2 text-lg font-semibold">{category}</h2>
            <div className="grid gap-3 md:grid-cols-2">
              {guides.map((guide) => {
                const standalone = standaloneGuides.find(
                  (s) => s.slug === guide.slug
                );
                const isNew = standalone ? isNewGuide(standalone.createdAt) : false;
                return (
                  <Link
                    key={guide.slug}
                    href={`/guides/${guide.slug}`}
                    className="group rounded-lg border bg-card p-4 transition hover:bg-accent/40"
                  >
                    <div className="flex items-start gap-3">
                      <div className="mt-0.5 flex h-8 w-8 items-center justify-center rounded-full bg-muted text-base">
                        <span>{getCategoryIcon(category)}</span>
                      </div>
                      <div className="flex-1">
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="mb-1 text-sm font-semibold group-hover:underline">
                            {guide.title}
                          </h3>
                          {isNew && (
                            <span className="rounded-full bg-emerald-500/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-emerald-400 whitespace-nowrap">
                              New
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-muted-foreground line-clamp-3">
                          {guide.description}
                        </p>
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          </section>
        ))}
      </div>

      {sortedMdxGuides.length > 0 && (
        <GuidesIndexClient guides={sortedMdxGuides} />
      )}
    </main>
  );
}
