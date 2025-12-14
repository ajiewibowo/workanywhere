// app/sandbox/programmatic/roles/[slug]/page.tsx

import { notFound } from "next/navigation";

import { getRoleConfig, resolveSeoForRole } from "@/lib/programmatic/role-factory/RoleFactory";
import { RoleTemplate } from "@/lib/programmatic/templates/__locked__/role-template";
import { loadProgrammaticJobsForRole } from "@/lib/programmatic/data-loader";
import type { ProgrammaticRoleConfig, ProgrammaticRoleSlug } from "@/lib/programmatic/types";
import { normalizeRoleSlug } from "@/lib/programmatic/utils/normalize-role-slug";
import { normalizeRolePageData } from "@/lib/role-page/normalizeRolePageData";

// 🔹 JSON-LD Schema (Phase 12)
import { buildRoleJsonLd } from "@/lib/programmatic/seo/role-jsonld";
import { getRoleInsightsData } from "@/lib/roles/get-role-insights-data";

type PageProps = {
  params: Promise<{
    slug: string;
  }>;
};

/**
 * Phase 37: Canonical slug resolver
 * Strips "-remote" suffix from sandbox URLs
 * Example: "software-engineer-remote" → "software-engineer"
 */
function toCanonicalRoleSlug(raw: string): string {
  return raw.replace(/-remote$/, "");
}

// 🚀 SANDBOX ROLE PAGE
// Route: /sandbox/programmatic/roles/[slug]
export default async function SandboxRolePage({ params }: PageProps) {
  const { slug } = await params;
  const rawSlug = slug;
  const canonicalSlug = toCanonicalRoleSlug(rawSlug);
  const normalizedSlug = normalizeRoleSlug(canonicalSlug);

  // Phase 37: Try canonical first, then raw slug
  const roleConfig =
    getRoleConfig(normalizedSlug) ||
    getRoleConfig(normalizeRoleSlug(rawSlug));

  const found = !!roleConfig;

  console.log("[RoleSandbox] slug=", rawSlug, "canonical=", canonicalSlug, "normalized=", normalizedSlug, "found=", found);

  if (!found) {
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

  // 🧩 Build normalized data object for RoleTemplate
  const normalizedData = normalizeRolePageData({
    hero: {
      title: roleConfig.title,
      description: seo.description,
    },
    jobs,
    roleTitle: roleConfig.title,
    roleSlug: normalizedSlug,
  });

  return (
    <>
      {jsonLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: jsonLd }}
        />
      )}
      <RoleTemplate config={templateConfig} data={normalizedData} />
    </>
  );
}

