import type { Metadata } from "next";
import {
  getRemoteJobsConfigOrFallback,
  remoteJobsConfig,
} from "@/lib/remoteJobsConfig";
import { buildCanonical } from "@/lib/seo";
import { getTierSCategoryConfig } from "@/lib/categories/tierSCategoryMap";
import { RemoteJobsCategoryRootPage } from "./_components/remote-jobs-category-root-page";
import { buildMetadata } from "@/lib/seo/metadata";
import { resolveProgrammaticRole } from "@/lib/programmatic/entity-resolver";
import { loadProgrammaticJobsForRole } from "@/lib/programmatic/data-loader";
import { RoleTemplate } from "@/lib/programmatic/templates/role-template";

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
  
  // Check if this is a programmatic role first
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

  // Check if this is a programmatic role first
  const programmaticConfig = resolveProgrammaticRole(slug);
  if (programmaticConfig) {
    const jobs = await loadProgrammaticJobsForRole(programmaticConfig.slug);
    return <RoleTemplate config={programmaticConfig} jobs={jobs} />;
  }

  // Fallback: existing page rendering for non-programmatic slugs
  return <RemoteJobsCategoryRootPage slug={slug} page={1} />;
}
