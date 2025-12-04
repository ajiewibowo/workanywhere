import type { Metadata } from "next";
import { redirect, notFound } from "next/navigation";
import { HomeRootPage } from "../../_components/home-root-page";
import { buildCanonical } from "@/lib/seo";

export async function generateMetadata({
  params,
  searchParams,
}: {
  params: Promise<{ page: string }>;
  searchParams: Promise<{ q?: string; employment_type?: string; skill?: string; category?: string; atsOnly?: string; sort?: string }>;
}): Promise<Metadata> {
  const { page } = await params;
  const pageNumber = parseInt(page, 10);

  // Page 1 should redirect to /, so canonical should be /
  if (pageNumber === 1) {
    return {
      alternates: {
        canonical: buildCanonical("/"),
      },
    };
  }

  return {
    alternates: {
      canonical: buildCanonical(`/page/${pageNumber}`),
    },
  };
}

export default async function PaginatedHomePage({
  params,
  searchParams,
}: {
  params: Promise<{ page: string }>;
  searchParams: Promise<{ q?: string; employment_type?: string; skill?: string; category?: string; atsOnly?: string; sort?: string }>;
}) {
  const { page } = await params;
  const sp = await searchParams;

  const pageNumber = parseInt(page, 10);

  // Validate page number
  if (isNaN(pageNumber) || pageNumber < 1) {
    notFound();
  }

  const q = (sp.q ?? "").trim();
  const skill = typeof sp.skill === "string" ? sp.skill.trim() : undefined;
  const category = typeof sp.category === "string" ? sp.category.trim() : undefined;
  const employmentType = sp.employment_type || undefined;
  const atsOnly = sp.atsOnly === 'true';
  const sort = sp.sort === 'recent' ? 'recent' : 'posted';

  // 🎯 Query Normalization: skill & category → q
  // Priority: q > category > skill
  let normalizedQuery = q;
  if (!normalizedQuery && category) {
    normalizedQuery = category;
  }
  if (!normalizedQuery && skill) {
    normalizedQuery = skill;
  }

  // Redirect page 1 to homepage (preserve query params with normalized query)
  if (pageNumber === 1) {
    const queryParams = new URLSearchParams();
    if (normalizedQuery) queryParams.set("q", normalizedQuery);
    if (employmentType) queryParams.set("employment_type", employmentType);
    if (atsOnly) queryParams.set("atsOnly", "true");
    if (sort && sort !== 'posted') queryParams.set("sort", sort);
    const queryString = queryParams.toString();
    redirect(queryString ? `/?${queryString}` : "/");
  }

  return (
    <HomeRootPage
      page={pageNumber}
      searchQuery={normalizedQuery || undefined}
      employmentType={employmentType}
      atsOnly={atsOnly}
      sort={sort}
    />
  );
}

