import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { JOB_CATEGORIES } from "@/data/jobCategories";
import { humanizeCategorySlug } from "@/lib/jobs/categoryHelpers";
import { buildCanonical } from "@/lib/seo";
import { CategoryJobsPageView } from "./_components/category-jobs-page-view";

type PageProps = {
  params: Promise<{
    slug: string;
  }>;
};

export const revalidate = 3600; // ISR: revalidate every hour (matches remote-jobs)

export async function generateStaticParams() {
  return JOB_CATEGORIES.map((slug) => ({ slug }));
}

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { slug } = await params;

  if (!JOB_CATEGORIES.includes(slug)) {
    return {};
  }

  const categoryName = humanizeCategorySlug(slug);
  const title = `${categoryName} Remote Jobs | WorkAnywhere.pro`;
  const description = `Browse curated ${categoryName.toLowerCase()} remote jobs from top global companies. Updated daily with new opportunities.`;
  const url = buildCanonical(`/jobs/category/${slug}`);

  return {
    title,
    description,
    alternates: {
      canonical: url,
    },
    openGraph: {
      title,
      description,
      url,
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

export default async function CategoryPage({ params }: PageProps) {
  const { slug } = await params;

  if (!JOB_CATEGORIES.includes(slug)) {
    notFound();
  }

  return <CategoryJobsPageView slug={slug} page={1} />;
}

