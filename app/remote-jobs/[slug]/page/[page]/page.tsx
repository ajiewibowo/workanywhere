import type { Metadata } from "next";
import { redirect, notFound } from "next/navigation";
import { RemoteJobsCategoryRootPage } from "../../_components/remote-jobs-category-root-page";
import { buildCanonical } from "@/lib/seo";
import { getRemoteJobsConfigOrFallback, SKILL_CATEGORY_SLUG_SET } from "@/lib/remoteJobsConfig";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string; page: string }>;
}): Promise<Metadata> {
  const { slug, page } = await params;

  // ⛔ PHASE 40: STRICT GUARD - Only allow skill/category pagination
  if (!SKILL_CATEGORY_SLUG_SET.has(slug)) {
    return {}; // Return empty metadata for invalid slugs
  }

  const pageNumber = parseInt(page, 10);
  const config = getRemoteJobsConfigOrFallback(slug);
  
  // Page 1 should redirect to /remote-jobs/[slug], so canonical should be /remote-jobs/[slug]
  if (pageNumber === 1) {
    return {
      alternates: {
        canonical: buildCanonical(`/remote-jobs/${slug}`),
      },
    };
  }
  
  const title = `${config.label} Remote Jobs - Page ${pageNumber} | WorkAnywhere.pro`;
  const description =
    config.description ||
    `Find curated remote ${config.label.toLowerCase()} jobs from verified companies worldwide. Updated daily.`;
  
  return {
    title,
    description,
    alternates: {
      canonical: buildCanonical(`/remote-jobs/${slug}/page/${pageNumber}`),
    },
    openGraph: {
      title,
      description,
      url: buildCanonical(`/remote-jobs/${slug}/page/${pageNumber}`),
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

export default async function PaginatedRemoteJobsCategoryPage({
  params,
}: {
  params: Promise<{ slug: string; page: string }>;
}) {
  const { slug, page } = await params;

  // ⛔ PHASE 40: STRICT GUARD - Only allow skill/category pagination
  // Role pages do not support pagination
  if (!SKILL_CATEGORY_SLUG_SET.has(slug)) {
    notFound();
  }

  const pageNumber = parseInt(page, 10);

  // Validate page number
  if (isNaN(pageNumber) || pageNumber < 1) {
    notFound();
  }

  // Redirect page 1 to /remote-jobs/[slug]
  if (pageNumber === 1) {
    redirect(`/remote-jobs/${slug}`);
  }

  return (
    <RemoteJobsCategoryRootPage
      slug={slug}
      page={pageNumber}
    />
  );
}

