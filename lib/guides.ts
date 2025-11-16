import { guidesBySlug, type GuidePage } from "@/data/guides";

/**
 * Get multiple guides by their slugs.
 * Returns guides in the order of the input slugs array.
 * Filters out any slugs that don't match existing guides.
 */
export function getGuidesBySlugs(slugs: string[]): GuidePage[] {
  return slugs
    .map((slug) => guidesBySlug[slug])
    .filter((guide): guide is GuidePage => Boolean(guide));
}
