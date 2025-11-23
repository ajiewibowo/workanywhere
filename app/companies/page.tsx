import type { Metadata } from 'next';
import { CompaniesRootPage } from './_components/companies-root-page';
import { buildCanonical } from '@/lib/seo';

export const metadata: Metadata = {
  title: "WorkAnywhere.pro – Companies That Hire Without Borders",
  description:
    "Discover remote-first companies hiring globally. Explore teams, cultures, and roles from employers who truly work anywhere.",
  alternates: {
    canonical: buildCanonical("/companies"),
  },
};

export default async function CompaniesPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; active?: string }>;
}) {
  const params = await searchParams;
  const search = params.q;
  const activeOnly = params.active === '1' || params.active === 'true';

  return (
    <CompaniesRootPage
      page={1}
      searchQuery={search}
      activeOnly={activeOnly}
    />
  );
}
