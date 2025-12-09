import type { Metadata } from 'next';
import { CompaniesRootPage } from './_components/companies-root-page';
import { buildMetadata } from '@/lib/seo/metadata';

export const metadata: Metadata = buildMetadata("company", {
  title: "WorkAnywhere.pro – Companies That Hire Without Borders",
  description:
    "Discover remote-first companies hiring globally. Explore teams, cultures, and roles from employers who truly work anywhere.",
  pathname: "/companies",
});

export default async function CompaniesPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; search?: string; active?: string }>;
}) {
  const params = await searchParams;
  // Support both 'q' and 'search' query parameters
  const search = params.search ?? params.q;
  const activeOnly = params.active === '1' || params.active === 'true';

  return (
    <CompaniesRootPage
      page={1}
      searchQuery={search}
      activeOnly={activeOnly}
    />
  );
}
