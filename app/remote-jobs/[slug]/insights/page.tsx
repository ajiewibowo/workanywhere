// app/remote-jobs/[slug]/insights/page.tsx

import { notFound } from "next/navigation";
import { getRoleInsightsData } from "@/lib/roles/get-role-insights-data";
import { RoleInsightsSection } from "../components/insights-ui/RoleInsightsSection";

export const metadata = {
  robots: "noindex, follow",
};

interface PageProps {
  params: Promise<{
    slug: string;
  }>;
}

export default async function InsightsPage({ params }: PageProps) {
  const { slug } = await params;
  const normalizedSlug = slug?.toLowerCase().trim();

  const data = await getRoleInsightsData(normalizedSlug);

  console.log("[InsightsPage] slug=", normalizedSlug, "found=", !!data);

  if (!data) {
    return notFound();
  }

  return <RoleInsightsSection data={data} />;
}

