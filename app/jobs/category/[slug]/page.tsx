// app/jobs/category/[slug]/page.tsx
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { JOB_CATEGORIES } from "@/data/jobCategories";
import { getJobsByCategory } from "@/lib/jobs";
import { JobList } from "@/app/components/job-list";
import { buildCategoryTitle, humanizeCategorySlug } from "@/lib/jobs/categoryHelpers";
import { CategoryItemListJsonLd } from "@/components/seo/CategoryItemListJsonLd";
import { getSiteUrl } from "@/lib/site";

type PageProps = {
  params: Promise<{
    slug: string;
  }>;
};

export const revalidate = 600; // 10 menit, sesuaikan kalau ada pattern global

export async function generateStaticParams() {
  return JOB_CATEGORIES.map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;

  if (!JOB_CATEGORIES.includes(slug)) {
    return {};
  }

  const human = humanizeCategorySlug(slug);
  const title = `${human} Remote Jobs | WorkAnywhere.pro`;
  const description = `Browse curated ${human.toLowerCase()} remote jobs from top global companies. Updated daily with new opportunities.`;
  const siteUrl = getSiteUrl();
  const canonicalUrl = `${siteUrl}/jobs/category/${slug}`;

  return {
    title,
    description,
    alternates: {
      canonical: canonicalUrl,
    },
    openGraph: {
      title,
      description,
      url: canonicalUrl,
      type: "website",
      siteName: "WorkAnywhere.pro",
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
    },
  };
}

export default async function CategoryPage({ params }: PageProps) {
  const { slug } = await params;

  if (!JOB_CATEGORIES.includes(slug)) {
    notFound();
  }

  const { jobs, count } = await getJobsByCategory(slug, 100);

  const human = humanizeCategorySlug(slug);
  const pageTitle = buildCategoryTitle(slug);

  // Filter jobs with valid slugs for JSON-LD
  const validJobs = (jobs || []).filter((job): job is typeof job & { slug: string } =>
    job.slug !== null && job.slug !== undefined
  );

  return (
    <main className="max-w-5xl mx-auto px-4 py-10">
      <header className="mb-8">
        <h1 className="text-3xl font-bold tracking-tight mb-2">
          {pageTitle}
        </h1>
        <p className="text-muted-foreground max-w-2xl">
          Discover curated {human.toLowerCase()} remote jobs from vetted global
          companies. Updated frequently with fresh opportunities.
        </p>
        {count > 0 && (
          <p className="text-sm text-muted-foreground mt-2">
            {count} {count === 1 ? "job" : "jobs"} found
          </p>
        )}
      </header>

      <CategoryItemListJsonLd slug={slug} jobs={validJobs} />

      {/* Reuse komponen list yang sudah ada di project */}
      <section>
        {jobs.length === 0 ? (
          <div className="mt-8 rounded-lg border border-border bg-muted/60 p-12 text-center">
            <p className="text-lg text-muted-foreground">
              No remote {human.toLowerCase()} roles found right now. Check back soon or explore other categories.
            </p>
          </div>
        ) : (
          <JobList jobs={jobs} />
        )}
      </section>
    </main>
  );
}

