import type { Metadata } from "next";
import { HomeRootPage } from "./_components/home-root-page";
import { buildCanonical } from "@/lib/seo";

export const metadata: Metadata = {
  alternates: {
    canonical: buildCanonical("/"),
  },
};

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; employment_type?: string; skill?: string; atsOnly?: string; sort?: string }>;
}) {
  const sp = await searchParams;
  const q = (sp.q ?? "").trim();
  const employmentType = sp.employment_type || undefined;
  const skill = typeof sp.skill === "string" ? sp.skill : undefined;
  const atsOnly = sp.atsOnly === 'true';
  const sort = sp.sort === 'recent' ? 'recent' : 'posted';

  return (
    <HomeRootPage
      page={1}
      searchQuery={q || undefined}
      employmentType={employmentType}
      skill={skill}
      atsOnly={atsOnly}
      sort={sort}
    />
  );
}
