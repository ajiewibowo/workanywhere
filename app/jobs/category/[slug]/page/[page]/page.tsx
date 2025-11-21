import type { Metadata } from "next";
import { redirect, notFound } from "next/navigation";
import { JOB_CATEGORIES } from "@/data/jobCategories";
import { humanizeCategorySlug } from "@/lib/jobs/categoryHelpers";
import { buildCanonical } from "@/lib/seo";
import { CategoryJobsPageView } from "../../_components/category-jobs-page-view";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string; page: string }>;
}): Promise<Metadata> {
  const { slug, page } = await params;
  const pageNumber = parseInt(page, 10);

  if (!JOB_CATEGORIES.includes(slug)) {
    return {};
  }

  const categoryName = humanizeCategorySlug(slug);

  // Page 1 should redirect to /jobs/category/[slug], so canonical should be /jobs/category/[slug]
  if (pageNumber === 1) {
    return {
      alternates: {
        canonical: buildCanonical(`/jobs/category/${slug}`),
      },
    };
  }

  const title = `${categoryName} Remote Jobs - Page ${pageNumber} | WorkAnywhere.pro`;
  const description = `Browse curated ${categoryName.toLowerCase()} remote jobs from top global companies. Updated daily with new opportunities.`;

  return {
    title,
    description,
    alternates: {
      canonical: buildCanonical(`/jobs/category/${slug}/page/${pageNumber}`),
    },
    openGraph: {
      title,
      description,
      url: buildCanonical(`/jobs/category/${slug}/page/${pageNumber}`),
      siteName: "WorkAnywhere.pro",
      type: "website",
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
    },
  };
}

export default async function PaginatedCategoryPage({
  params,
}: {
  params: Promise<{ slug: string; page: string }>;
}) {
  const { slug, page } = await params;

  if (!JOB_CATEGORIES.includes(slug)) {
    notFound();
  }

  const pageNumber = parseInt(page, 10);

  // Validate page number
  if (isNaN(pageNumber) || pageNumber < 1) {
    notFound();
  }

  // Redirect page 1 to /jobs/category/[slug]
  if (pageNumber === 1) {
    redirect(`/jobs/category/${slug}`);
  }

  return <CategoryJobsPageView slug={slug} page={pageNumber} />;
}
