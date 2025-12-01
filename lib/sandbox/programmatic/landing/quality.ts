/**
 * Quality & Hash Utilities (Phase 3B - Sandbox)
 * 
 * Pure functions for computing content quality scores, hashes, and tier decisions.
 * All functions are deterministic and have no side effects.
 */

import { createHash } from "crypto";
import type {
  LandingContent,
  LandingContentSection,
  LandingFAQItem,
  LandingContentTier,
} from "./content-types";

/**
 * Compute a stable SHA-256 hash of landing content for deduplication
 * 
 * @param content - Content to hash (slug, intro, sections, faqs)
 * @returns Hexadecimal hash string
 */
export function computeLandingContentHash(
  content: Pick<LandingContent, "slug" | "intro" | "sections" | "faqs">
): string {
  const hashInput = JSON.stringify({
    slug: content.slug,
    intro: content.intro,
    sections: content.sections.map((s) => ({
      id: s.id,
      title: s.title,
      body: s.body,
    })),
    faqs: content.faqs.map((f) => ({
      question: f.question,
      answer: f.answer,
    })),
  });

  return createHash("sha256").update(hashInput).digest("hex");
}

/**
 * Estimate content quality score based on heuristics
 * 
 * Scoring factors:
 * - Intro length (target: 100-300 chars = good)
 * - Number of sections (more = better, up to a point)
 * - Number of FAQs (more = better, up to a point)
 * - Optional: jobCount boost
 * - Optional: popularityScore boost
 * 
 * @param input - Content and optional context
 * @returns Quality score between 0-100
 */
export function estimateLandingContentQuality(input: {
  intro: string;
  sections: LandingContentSection[];
  faqs: LandingFAQItem[];
  jobCount?: number;
  popularityScore?: number;
}): number {
  let score = 0;

  // Intro quality (0-30 points)
  const introLength = input.intro.trim().length;
  if (introLength >= 100 && introLength <= 300) {
    score += 30; // Optimal length
  } else if (introLength >= 50 && introLength < 100) {
    score += 20; // Acceptable but short
  } else if (introLength >= 300 && introLength <= 500) {
    score += 25; // Long but acceptable
  } else if (introLength > 0) {
    score += 10; // Has content but not ideal
  }

  // Sections quality (0-35 points)
  const sectionCount = input.sections.length;
  if (sectionCount >= 3 && sectionCount <= 6) {
    score += 35; // Optimal range
  } else if (sectionCount === 2) {
    score += 25; // Good
  } else if (sectionCount === 1) {
    score += 15; // Minimal
  } else if (sectionCount > 6) {
    score += 30; // Many sections (slight penalty for too many)
  }

  // Check section content quality
  const sectionsWithContent = input.sections.filter(
    (s) => s.title.trim().length > 0 && s.body.trim().length > 50
  ).length;
  if (sectionsWithContent === sectionCount && sectionCount > 0) {
    score += 5; // Bonus: all sections have good content
  }

  // FAQs quality (0-25 points)
  const faqCount = input.faqs.length;
  if (faqCount >= 4 && faqCount <= 8) {
    score += 25; // Optimal range
  } else if (faqCount === 3) {
    score += 20; // Good
  } else if (faqCount === 2) {
    score += 15; // Acceptable
  } else if (faqCount === 1) {
    score += 10; // Minimal
  } else if (faqCount > 8) {
    score += 22; // Many FAQs (slight penalty)
  }

  // Check FAQ content quality
  const faqsWithContent = input.faqs.filter(
    (f) => f.question.trim().length > 10 && f.answer.trim().length > 30
  ).length;
  if (faqsWithContent === faqCount && faqCount > 0) {
    score += 5; // Bonus: all FAQs have good content
  }

  // Job count boost (0-5 points)
  if (input.jobCount !== undefined && input.jobCount > 0) {
    if (input.jobCount >= 50) {
      score += 5; // High job count
    } else if (input.jobCount >= 20) {
      score += 3; // Moderate job count
    } else if (input.jobCount >= 5) {
      score += 1; // Low but present
    }
  }

  // Popularity score boost (0-5 points)
  if (input.popularityScore !== undefined && input.popularityScore > 0) {
    if (input.popularityScore >= 0.8) {
      score += 5; // Very popular
    } else if (input.popularityScore >= 0.5) {
      score += 3; // Moderately popular
    } else if (input.popularityScore >= 0.2) {
      score += 1; // Somewhat popular
    }
  }

  // Clamp between 0-100
  return Math.max(0, Math.min(100, score));
}

/**
 * Decide content tier based on quality score
 * 
 * Tier mapping:
 * - tier1: ≥ 80 (high quality)
 * - tier2: ≥ 65 (good quality)
 * - tier3: ≥ 45 (acceptable quality)
 * - tier4: < 45 (low quality)
 * 
 * @param qualityScore - Quality score (0-100)
 * @returns Content tier
 */
export function decideLandingTier(
  qualityScore: number
): LandingContentTier {
  if (qualityScore >= 80) {
    return "tier1";
  }
  if (qualityScore >= 65) {
    return "tier2";
  }
  if (qualityScore >= 45) {
    return "tier3";
  }
  return "tier4";
}

