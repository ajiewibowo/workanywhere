// app/sandbox/programmatic/roles/[slug]/page.tsx

import { notFound } from "next/navigation";

import { getRoleConfig, resolveSeoForRole } from "@/lib/programmatic/role-factory/RoleFactory";
import { RoleTemplate } from "@/lib/programmatic/templates/role-template";
import { loadProgrammaticJobsForRole } from "@/lib/programmatic/data-loader";
import type { ProgrammaticRoleConfig, ProgrammaticRoleSlug } from "@/lib/programmatic/types";
import { normalizeRoleSlug } from "@/lib/programmatic/utils/normalize-role-slug";

// 🔹 JSON-LD Schema (Phase 12)
import { buildRoleJsonLd } from "@/lib/programmatic/seo/role-jsonld";
import { getRoleInsightsData } from "@/lib/roles/get-role-insights-data";

type PageProps = {
  params: Promise<{
    slug: string;
  }>;
};

// 🚀 SANDBOX ROLE PAGE
// Route: /sandbox/programmatic/roles/[slug]
export default async function SandboxRolePage({ params }: PageProps) {
  const { slug } = await params;
  const rawSlug = slug;
  const normalizedSlug = normalizeRoleSlug(rawSlug);

  const roleConfig = getRoleConfig(normalizedSlug);

  // Logging kecil untuk debug (aman, cuma di server)
  if (process.env.NODE_ENV === "development" && rawSlug !== normalizedSlug) {
    console.log("[RoleSandbox] slug normalized:", { rawSlug, normalizedSlug, found: !!roleConfig });
  } else {
    console.log("[RoleSandbox] slug=", normalizedSlug, "found=", !!roleConfig);
  }

  if (!roleConfig) {
    // 404 sandbox aja, nggak ngaruh ke publik
    notFound();
  }

  const seo = resolveSeoForRole(roleConfig);

  // 🧩 ADAPTER → ubah roleConfig → RoleTemplate config
  const templateConfig: ProgrammaticRoleConfig = {
    slug: roleConfig.slug as ProgrammaticRoleSlug,
    label: roleConfig.title,
    h1: roleConfig.title,
    seoTitle: seo.title,
    seoDescription: seo.description,
    path: `/sandbox/programmatic/roles/${roleConfig.slug}`,
    canonicalUrl: `https://www.workanywhere.pro/sandbox/programmatic/roles/${roleConfig.slug}`,
  };

  // 💼 Jobs sandbox: load dari loadProgrammaticJobsForRole
  const roleSlug = roleConfig.slug as ProgrammaticRoleSlug;
  const jobs = await loadProgrammaticJobsForRole(roleSlug);

  // 🔹 Load insights data for JSON-LD
  const insightsData = await getRoleInsightsData(normalizedSlug);

  // 🔹 Build JSON-LD schema (WebPage + BreadcrumbList + Occupation + JobPosting)
  let jsonLd = "";
  if (insightsData) {
    jsonLd = buildRoleJsonLd({
      slug: normalizedSlug,
      roleName: insightsData.title,
      summary: insightsData.overview,
      metrics: {
        salaryLow: insightsData.salary.low,
        salaryHigh: insightsData.salary.high,
        salaryMedian: insightsData.salary.median,
        activeRoles: insightsData.metrics.activeRoles,
        jobsLast30d: insightsData.metrics.jobsLast30d,
        remoteStatus: insightsData.quickFacts.remoteStatus,
        trendLabel: insightsData.metrics.trendLabel,
      },
      skills: insightsData.keySkills,
      jobs,
    });
  }

  return (
    <>
      {jsonLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: jsonLd }}
        />
      )}
      <RoleTemplate config={templateConfig} jobs={jobs} />
    </>
  );
}

