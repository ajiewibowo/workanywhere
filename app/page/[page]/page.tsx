import type { Metadata } from "next";
import { redirect, notFound } from "next/navigation";
import { HomeRootPage } from "../../_components/home-root-page";
import { buildCanonical } from "@/lib/seo";

export async function generateMetadata({
  params,
  searchParams,
}: {
  params: Promise<{ page: string }>;
  searchParams: Promise<{ q?: string; employment_type?: string; skill?: string; atsOnly?: string; sort?: string }>;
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
  searchParams: Promise<{ q?: string; employment_type?: string; skill?: string; atsOnly?: string; sort?: string }>;
}) {
  const { page } = await params;
  const sp = await searchParams;

  const pageNumber = parseInt(page, 10);

  // Validate page number
  if (isNaN(pageNumber) || pageNumber < 1) {
    notFound();
  }

  // Redirect page 1 to homepage (preserve query params)
  if (pageNumber === 1) {
    const queryParams = new URLSearchParams();
    if (sp.q) queryParams.set("q", sp.q);
    if (sp.employment_type) queryParams.set("employment_type", sp.employment_type);
    if (sp.skill) queryParams.set("skill", sp.skill);
    if (sp.atsOnly === 'true') queryParams.set("atsOnly", "true");
    if (sp.sort) queryParams.set("sort", sp.sort);
    const queryString = queryParams.toString();
    redirect(queryString ? `/?${queryString}` : "/");
  }

  const q = (sp.q ?? "").trim();
  const employmentType = sp.employment_type || undefined;
  const skill = typeof sp.skill === "string" ? sp.skill : undefined;
  const atsOnly = sp.atsOnly === 'true';
  const sort = sp.sort === 'recent' ? 'recent' : 'posted';

  return (
    <HomeRootPage
      page={pageNumber}
      searchQuery={q || undefined}
      employmentType={employmentType}
      skill={skill}
      atsOnly={atsOnly}
      sort={sort}
    />
  );
}

