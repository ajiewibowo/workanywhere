import type { Metadata } from "next";
import { redirect, notFound } from "next/navigation";
import { CompaniesRootPage } from "../../_components/companies-root-page";
import { buildCanonical } from "@/lib/seo";

export async function generateMetadata({
  params,
  searchParams,
}: {
  params: Promise<{ page: string }>;
  searchParams: Promise<{ q?: string; active?: string }>;
}): Promise<Metadata> {
  const { page } = await params;
  const pageNumber = parseInt(page, 10);
  
  // Page 1 should redirect to /companies, so canonical should be /companies
  if (pageNumber === 1) {
    return {
      alternates: {
        canonical: buildCanonical("/companies"),
      },
    };
  }
  
  return {
    alternates: {
      canonical: buildCanonical(`/companies/page/${pageNumber}`),
    },
  };
}

export default async function PaginatedCompaniesPage({
  params,
  searchParams,
}: {
  params: Promise<{ page: string }>;
  searchParams: Promise<{ q?: string; active?: string }>;
}) {
  const { page } = await params;
  const sp = await searchParams;

  const pageNumber = parseInt(page, 10);

  // Validate page number
  if (isNaN(pageNumber) || pageNumber < 1) {
    notFound();
  }

  // Redirect page 1 to /companies (preserve query params)
  if (pageNumber === 1) {
    const queryParams = new URLSearchParams();
    if (sp.q) queryParams.set("q", sp.q);
    if (sp.active) queryParams.set("active", sp.active);
    const queryString = queryParams.toString();
    redirect(queryString ? `/companies?${queryString}` : "/companies");
  }

  const search = sp.q;
  const activeOnly = sp.active === '1' || sp.active === 'true';

  return (
    <CompaniesRootPage
      page={pageNumber}
      searchQuery={search}
      activeOnly={activeOnly}
    />
  );
}

