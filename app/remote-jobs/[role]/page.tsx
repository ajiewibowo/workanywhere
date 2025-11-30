/**
 * Programmatic Engine v1 - Role Page
 * 
 * Route handler for /remote-jobs/[role] using the Programmatic Engine.
 * 
 * This is a skeleton implementation that:
 * - Resolves role entity from URL slug
 * - Loads jobs for that role
 * - Renders using RoleTemplate
 */

import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { resolveEntityFromSlug } from "@/lib/programmatic/entity-resolver";
import { loadJobsForRole } from "@/lib/programmatic/data-loader";
import { RoleTemplate } from "@/lib/programmatic/templates/role-template";
import { buildMetadata } from "@/lib/seo/metadata";

export const revalidate = 3600; // ISR: revalidate every hour

export async function generateMetadata({
  params,
}: {
  params: Promise<{ role: string }>;
}): Promise<Metadata> {
  const { role } = await params;
  const entity = resolveEntityFromSlug({ roleSlug: role });

  if (!entity) {
    return buildMetadata("roleCategory", {
      title: "Role not found | WorkAnywhere.pro",
      description: "The role you're looking for may not exist.",
      pathname: `/remote-jobs/${role}`,
    });
  }

  const title = `Remote ${entity.name} Jobs | WorkAnywhere.pro`;
  const description = `Find curated remote ${entity.name.toLowerCase()} jobs from verified companies worldwide. Updated daily.`;

  return buildMetadata("roleCategory", {
    title,
    description,
    pathname: `/remote-jobs/${role}`,
    role: entity.name,
  });
}

export default async function RolePage({
  params,
}: {
  params: Promise<{ role: string }>;
}) {
  const { role } = await params;

  // Resolve entity from slug
  const entity = resolveEntityFromSlug({ roleSlug: role });

  if (!entity) {
    notFound();
  }

  // Load jobs for this role
  const jobs = await loadJobsForRole(entity);

  // Render using template
  return <RoleTemplate entity={entity} jobs={jobs} />;
}

