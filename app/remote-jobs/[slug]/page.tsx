import type { Metadata } from "next";
import { redirect } from "next/navigation";
import {
  getRemoteJobsConfigOrFallback,
  remoteJobsConfig,
} from "@/lib/remoteJobsConfig";
import { getTierSCategoryConfig } from "@/lib/categories/tierSCategoryMap";
import { buildMetadata } from "@/lib/seo/metadata";
import { resolveProgrammaticRole } from "@/lib/programmatic/entity-resolver";
import { loadProgrammaticJobsForRole } from "@/lib/programmatic/data-loader";
import { RoleTemplate } from "@/lib/programmatic/templates/role-template";
import { getRoleConfig, resolveSeoForRole } from "@/lib/programmatic/role-factory/RoleFactory";
import { buildRoleMetadata, getRoleSemantic } from "@/lib/programmatic/seo/role-metadata";
import { stringifyRoleJsonLd } from "@/lib/programmatic/seo/role-jsonld";
import { stringifyRoleSchemaGraphForPage } from "@/lib/programmatic/seo/role-schema-composer";
import { getRedirectTarget } from "@/lib/programmatic/data/redirect-legacy-map";
import { getSkillPath, isKnownSkill } from "@/lib/programmatic/data/skill-map";

export const revalidate = 3600; // ISR: revalidate every hour

export async function generateStaticParams() {
  // Only prebuild canonical slugs from config
  // Fallback slugs will be generated on-demand via ISR
  return remoteJobsConfig.map((item) => ({ slug: item.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;

  // 🔐 Check RoleFactory first (v1 - Phase 6)
  const roleConfig = getRoleConfig(slug);
  if (roleConfig) {
    // Use buildRoleMetadata for semantic-enhanced metadata
    const meta = buildRoleMetadata(slug);

    return {
      title: meta.title,
      description: meta.description,
      openGraph: {
        ...meta.openGraph,
        url: `https://www.workanywhere.pro/remote-jobs/${slug}`,
        type: "website",
      },
      twitter: {
        ...meta.twitter,
        card: "summary",
      },
      alternates: {
        canonical: `/remote-jobs/${slug}`,
      },
    };
  }

  // Check if this is a programmatic role (legacy resolver)
  const programmaticConfig = resolveProgrammaticRole(slug);
  if (programmaticConfig) {
    return {
      title: programmaticConfig.seoTitle,
      description: programmaticConfig.seoDescription,
      alternates: {
        canonical: programmaticConfig.canonicalUrl,
      },
    };
  }

  // Fallback: existing metadata logic for non-programmatic slugs
  const config = getRemoteJobsConfigOrFallback(slug);
  const tierSConfig = getTierSCategoryConfig(slug);

  // Use Tier S metadata if available, otherwise fallback to existing logic
  const title = tierSConfig
    ? `${tierSConfig.title} | WorkAnywhere.pro`
    : `${config.label} Remote Jobs | WorkAnywhere.pro`;
  const description = tierSConfig
    ? tierSConfig.intent
    : config.description ||
      `Find curated remote ${config.label.toLowerCase()} jobs from verified companies worldwide. Updated daily.`;

  return buildMetadata("roleCategory", {
    title,
    description,
    pathname: `/remote-jobs/${slug}`,
  });
}

export default async function RemoteJobsBySlugPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  // 🚧 HARD GUARD: Role page hanya valid jika slug terdaftar di RoleFactory
  const roleConfig = getRoleConfig(slug);

  if (!roleConfig) {
    // 🔄 LEGACY REDIRECT LOGIC: Check for redirects before 404
    // 1. Check legacy category/role redirects (e.g., "remote-engineering-jobs")
    const legacyTarget = getRedirectTarget(slug);
    if (legacyTarget) {
      redirect(legacyTarget); // 301 redirect to /jobs?q=...
    }

    // 2. Check if slug matches a known skill (e.g., "python", "react", "communication")
    if (isKnownSkill(slug)) {
      redirect(getSkillPath(slug)); // Redirect to /jobs?q=...
    }

    // 3. Check if slug is in remoteJobsConfig (skill or category)
    const configItem = remoteJobsConfig.find((item) => item.slug === slug);
    if (configItem) {
      // Normalize all to use q= parameter for consistent search results
      redirect(`/jobs?q=${slug}`);
    }

    // 4. Final fallback: redirect to /jobs (search page)
    redirect("/jobs");
  }

  // ✅ Slug valid, proceed with RoleFactory data
  const seo = resolveSeoForRole(roleConfig);

  // Convert RoleFactory config to RoleTemplate format
  const templateConfig = {
    slug: roleConfig.slug as any, // Type will be expanded in Phase 6
    label: roleConfig.title,
    h1: roleConfig.title,
    seoTitle: seo.title,
    seoDescription: seo.description,
    path: `/remote-jobs/${roleConfig.slug}`,
    canonicalUrl: `https://www.workanywhere.pro${seo.canonical}`,
  };

  const jobs = await loadProgrammaticJobsForRole(roleConfig.slug as any);

  // 🎯 Generate JSON-LD Schema for role page
  const semantic = getRoleSemantic(slug);

  // Gabungkan skills dari semantic.coreSkills + defaultFilters.keywords
  const skillsFromSemantic = (semantic && Array.isArray(semantic.coreSkills))
    ? semantic.coreSkills as string[]
    : [];
  const skillsFromConfig = roleConfig.defaultFilters?.keywords ?? [];
  const mergedSkills = [...skillsFromSemantic, ...skillsFromConfig];

  const jsonLdString = stringifyRoleJsonLd({
    slug: roleConfig.slug,
    title: roleConfig.title,
    description: seo.description,
    skills: mergedSkills,
  });

  // Deduplicate skills untuk Breadcrumb + FAQ
  const uniqueSkills = Array.from(
    new Set(mergedSkills.map((s) => s.trim()).filter(Boolean))
  );

  // 🎯 Generate Breadcrumb + FAQ JSON-LD (@graph)
  const breadcrumbFaqJsonLd = stringifyRoleSchemaGraphForPage({
    slug: roleConfig.slug,
    title: roleConfig.title,
    skills: uniqueSkills,
    isRemoteNative: true,
  });

  return (
    <>
      {/* JSON-LD Schema for Occupation */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLdString }}
      />

      {/* JSON-LD Schema for Breadcrumb + FAQ (@graph) */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: breadcrumbFaqJsonLd }}
      />

      <RoleTemplate config={templateConfig} jobs={jobs} />
    </>
  );

  /*
    🚫 LEGACY FALLBACK DISABLED — Phase 6 RoleFactory adalah single source of truth

    Semua logic di bawah ini dimatikan:
    - resolveProgrammaticRole (legacy resolver)
    - RemoteJobsCategoryRootPage (non-programmatic fallback)
    - Auto-generated placeholder pages untuk unknown slugs

    Jika slug tidak ada di RoleFactory → 404.
  */

  // Check if this is a programmatic role (legacy resolver)
  // const programmaticConfig = resolveProgrammaticRole(slug);
  // if (programmaticConfig) {
  //   const jobs = await loadProgrammaticJobsForRole(programmaticConfig.slug);
  //   return <RoleTemplate config={programmaticConfig} jobs={jobs} />;
  // }

  // Fallback: existing page rendering for non-programmatic slugs
  // return <RemoteJobsCategoryRootPage slug={slug} page={1} />;
}
