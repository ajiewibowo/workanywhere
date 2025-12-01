/**
 * Indexation Engine v1 (Phase 3D - Sandbox)
 * 
 * Pure, deterministic functions for computing SEO indexation decisions
 * based on content quality, internal linking, and other signals.
 * 
 * This engine operates entirely in-memory with no side effects.
 * All decisions are transparent and explainable via reasons[].
 */

import { getLandingBySlug, listLandingPages } from "./loader";
import { generateLandingContent } from "./content-engine";
import { getInternalLinksForLanding } from "./link-engine";
import type {
  LandingIndexationInput,
  LandingIndexationDecision,
  IndexStatus,
  IndexPriority,
} from "./indexation-types";
import type { LandingContentTier } from "./content-types";

/**
 * Quality score threshold below which pages are marked noindex
 */
const MIN_QUALITY_SCORE = 45;

/**
 * Quality score threshold for high priority
 */
const HIGH_PRIORITY_QUALITY_THRESHOLD = 80;

/**
 * Link count threshold for high priority (combined with quality)
 */
const HIGH_PRIORITY_LINK_THRESHOLD = 4;

/**
 * Quality score threshold for medium priority
 */
const MEDIUM_PRIORITY_QUALITY_THRESHOLD = 65;

/**
 * Core decision function: determines indexation status and priority
 * based on input signals.
 * 
 * @param input - Input parameters for indexation decision
 * @returns Complete indexation decision with reasons
 */
export function decideIndexation(
  input: LandingIndexationInput
): LandingIndexationDecision {
  const reasons: string[] = [];
  let status: IndexStatus;
  let priority: IndexPriority;

  // Rule 1: Low quality content → noindex
  if (input.qualityScore < MIN_QUALITY_SCORE) {
    status = "noindex";
    priority = "low";
    reasons.push(
      `quality score below ${MIN_QUALITY_SCORE} (thin content risk)`
    );
  }
  // Rule 2: No internal links → noindex
  else if (input.linkCount === 0) {
    status = "noindex";
    priority = "low";
    reasons.push("no internal links (isolated page)");
  }
  // Rule 3: High quality + strong linking → index, high priority
  else if (
    input.qualityScore >= HIGH_PRIORITY_QUALITY_THRESHOLD &&
    input.linkCount >= HIGH_PRIORITY_LINK_THRESHOLD
  ) {
    status = "index";
    priority = "high";
    reasons.push("high content quality");
    reasons.push("strong internal linking");
  }
  // Rule 4: Good quality → index, medium priority
  else if (input.qualityScore >= MEDIUM_PRIORITY_QUALITY_THRESHOLD) {
    status = "index";
    priority = "medium";
    reasons.push("good content quality, moderate linking");
  }
  // Rule 5: Borderline → index, low priority
  else {
    status = "index";
    priority = "low";
    reasons.push("borderline content quality");
  }

  // Add tier-based reasons
  if (input.tier === "tier1" || input.tier === "tier2") {
    reasons.push(`high tier content (${input.tier})`);
  } else if (input.tier === "tier3" || input.tier === "tier4") {
    reasons.push(`lower tier content (${input.tier})`);
  }

  // Add link count context
  if (input.linkCount > 0 && input.linkCount < HIGH_PRIORITY_LINK_THRESHOLD) {
    reasons.push(`limited internal linking (${input.linkCount} links)`);
  }

  return {
    slug: input.slug,
    status,
    priority,
    tier: input.tier,
    qualityScore: input.qualityScore,
    linkCount: input.linkCount,
    jobCount: input.jobCount,
    popularityScore: input.popularityScore,
    reasons,
  };
}

/**
 * Get indexation decision for a specific landing page by slug
 * 
 * @param slug - Landing page slug
 * @returns Indexation decision or null if landing not found
 */
export async function getIndexationDecisionForSlug(
  slug: string
): Promise<LandingIndexationDecision | null> {
  // Step 1: Get landing definition
  const landing = getLandingBySlug(slug);
  if (!landing) {
    return null;
  }

  // Step 2: Generate content
  const content = await generateLandingContent(landing, {
    preferStub: true,
  });

  // Step 3: Get internal links
  const links = getInternalLinksForLanding(slug);

  // Step 4: Build input
  const input: LandingIndexationInput = {
    slug,
    qualityScore: content.qualityScore,
    tier: content.tier,
    linkCount: links?.all.length ?? 0,
    // For now, jobCount and popularityScore are stubs
    // Can be extended in future phases
    jobCount: undefined,
    popularityScore: undefined,
  };

  // Step 5: Make decision
  return decideIndexation(input);
}

/**
 * List indexation decisions for all landing pages
 * 
 * @returns Array of indexation decisions (filtered to exclude nulls)
 */
export async function listIndexationDecisions(): Promise<
  LandingIndexationDecision[]
> {
  const allLandings = listLandingPages();
  const decisions: LandingIndexationDecision[] = [];

  for (const landing of allLandings) {
    const decision = await getIndexationDecisionForSlug(landing.slug);
    if (decision) {
      decisions.push(decision);
    }
  }

  return decisions;
}

