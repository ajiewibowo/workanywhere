// app/remote-jobs/[slug]/insights/page.tsx

import { notFound } from "next/navigation";
import { getRoleConfig, resolveSeoForRole } from "@/lib/programmatic/role-factory/RoleFactory";
import { RoleTemplate } from "@/lib/programmatic/templates/role-template";
import { loadProgrammaticJobsForRole } from "@/lib/programmatic/data-loader";
import type { ProgrammaticRoleConfig, ProgrammaticRoleSlug } from "@/lib/programmatic/types";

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

  const roleConfig = getRoleConfig(normalizedSlug);

  console.log("[InsightsPage] slug=", normalizedSlug, "found=", !!roleConfig);

  if (!roleConfig) {
    return notFound();
  }

  const seo = resolveSeoForRole(roleConfig);

  // Build template config for RoleTemplate
  const templateConfig: ProgrammaticRoleConfig = {
    slug: roleConfig.slug as ProgrammaticRoleSlug,
    label: roleConfig.title,
    h1: roleConfig.title,
    seoTitle: seo.title,
    seoDescription: seo.description,
    path: `/remote-jobs/${roleConfig.slug}/insights`,
    canonicalUrl: `https://www.workanywhere.pro/remote-jobs/${roleConfig.slug}/insights`,
  };

  // Fetch jobs for this role (existing loader)
  const jobs = await loadProgrammaticJobsForRole(roleConfig.slug as ProgrammaticRoleSlug);

  return (
    <div className="max-w-6xl mx-auto py-10 px-4">
      <RoleTemplate config={templateConfig} jobs={jobs} />
    </div>
  );
}

