import { Guide, getAllGuides } from "./getAllGuides";

/**
 * Compute similarity score between two guides based on:
 * - Category match (+5 points)
 * - Slug token overlap (+2 per common token)
 * - Title/description keyword overlap (+1 per word > 4 chars)
 */
function computeSimilarityScore(
  targetGuide: Guide,
  candidateGuide: Guide
): number {
  let score = 0;

  // 1. Category match (same category = +5 points)
  if (
    targetGuide.frontmatter.category === candidateGuide.frontmatter.category &&
    targetGuide.frontmatter.category !== "General Guides"
  ) {
    score += 5;
  }

  // 2. Slug token overlap (+2 per common token)
  const targetSlugTokens = new Set(
    targetGuide.frontmatter.slug.match(/[a-z0-9]+/g) || []
  );
  const candidateSlugTokens =
    candidateGuide.frontmatter.slug.match(/[a-z0-9]+/g) || [];

  for (const token of candidateSlugTokens) {
    if (targetSlugTokens.has(token)) {
      score += 2;
    }
  }

  // 3. Title/description keyword overlap (+1 per common word > 4 chars)
  const targetText = `${targetGuide.frontmatter.title} ${targetGuide.frontmatter.description}`
    .toLowerCase()
    .match(/\b[a-z]{5,}\b/g); // Words with 5+ letters
  const candidateText = `${candidateGuide.frontmatter.title} ${candidateGuide.frontmatter.description}`
    .toLowerCase()
    .match(/\b[a-z]{5,}\b/g);

  if (targetText && candidateText) {
    const targetWords = new Set(targetText);
    for (const word of candidateText) {
      if (targetWords.has(word)) {
        score += 1;
      }
    }
  }

  return score;
}

/**
 * Get related guides for a target guide based on similarity scoring.
 *
 * @param targetSlug - The slug of the guide to find related guides for
 * @param limit - Maximum number of related guides to return (default: 5)
 * @returns Array of related guides, sorted by relevance
 */
export async function getRelatedGuides(
  targetSlug: string,
  limit = 5
): Promise<Guide[]> {
  try {
    // Load all guides
    const allGuidesArray = await getAllGuides();

    // Find the target guide
    const targetGuide = allGuidesArray.find(
      (g) => g.frontmatter.slug === targetSlug
    );

    // If target guide doesn't exist, return empty array
    if (!targetGuide) {
      return [];
    }

    // Filter out:
    // - The target guide itself
    // - Guides in "Legacy Guides" category
    const candidates = allGuidesArray.filter(
      (guide) =>
        guide.frontmatter.slug !== targetSlug &&
        guide.frontmatter.category !== "Legacy Guides"
    );

    // Compute similarity scores for each candidate
    const scoredGuides = candidates.map((candidate) => ({
      guide: candidate,
      score: computeSimilarityScore(targetGuide, candidate),
    }));

    // Sort by score (descending) and return top N
    const topGuides = scoredGuides
      .sort((a, b) => b.score - a.score)
      .slice(0, limit)
      .map((item) => item.guide);

    return topGuides;
  } catch (error) {
    console.error("Error computing related guides:", error);
    return [];
  }
}
