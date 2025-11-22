import type { Metadata } from "next";
import {
  getRemoteJobsConfigOrFallback,
  remoteJobsConfig,
} from "@/lib/remoteJobsConfig";
import { buildCanonical } from "@/lib/seo";
import { getTierSCategoryConfig } from "@/lib/categories/tierSCategoryMap";
import { RemoteJobsCategoryRootPage } from "./_components/remote-jobs-category-root-page";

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
  const url = buildCanonical(`/remote-jobs/${slug}`);

  return {
    title,
    description,
    alternates: {
      canonical: url,
    },
    openGraph: {
      title,
      description,
      url,
      siteName: "WorkAnywhere.pro",
      type: "website",
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
    },
  };
}

export default async function RemoteJobsBySlugPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  return <RemoteJobsCategoryRootPage slug={slug} page={1} />;
}
