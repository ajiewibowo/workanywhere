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
  searchParams: Promise<{ q?: string; employment_type?: string; skill?: string; category?: string; atsOnly?: string; sort?: string }>;
}) {
  const sp = await searchParams;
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

  return (
    <HomeRootPage
      page={1}
      searchQuery={normalizedQuery || undefined}
      employmentType={employmentType}
      atsOnly={atsOnly}
      sort={sort}
    />
  );
}
