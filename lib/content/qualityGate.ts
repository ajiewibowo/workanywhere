import { wordCount, fleschReadingEase } from "./textQuality";
import { jaccardShingleSim } from "./similarity";
import { rewriteForReadabilityMarkdown } from "@/lib/ai/readabilityRewrite";
import { TokenUsage } from "@/lib/ai/cost";

export interface QualityGateResult {
  passed: boolean;
  wordCount: number;
  flesch: number;
  similarity: number;
  markdown: string;
  status: "passed" | "failed" | "revised";
  usageTotals?: { inTokens: number; outTokens: number; totalTokens: number };
}

/**
 * Quality Gate: wordCount >= 1200 && 55 <= flesch <= 70 && similarity < 0.6
 * If fails, attempts one auto-revise using rewriteForReadabilityMarkdown.
 * If flesch < 50, attempts additional simplify rewrite.
 */
export async function qualityGate(
  markdown: string,
  recentArticles: Array<{ content_md: string }>,
  options: {
    minWordCount?: number;
    maxWordCount?: number;
    minFlesch?: number;
    maxFlesch?: number;
    maxSimilarity?: number;
  } = {}
): Promise<QualityGateResult> {
  const {
    minWordCount = 1200,
    maxWordCount = 2000,
    minFlesch = 55,
    maxFlesch = 70,
    maxSimilarity = 0.6,
  } = options;

  let currentMarkdown = markdown;
  let revised = false;
  let usageTotals = { inTokens: 0, outTokens: 0, totalTokens: 0 };

  function accumulateUsage(totals: typeof usageTotals, usage?: TokenUsage) {
    if (!usage) return totals;
    return {
      inTokens: totals.inTokens + (usage.prompt_tokens || 0),
      outTokens: totals.outTokens + (usage.completion_tokens || 0),
      totalTokens: totals.totalTokens + (usage.total_tokens || 0),
    };
  }

  // Check similarity first
  const similarity = recentArticles.length
    ? Math.max(...recentArticles.map((a) => jaccardShingleSim(a.content_md, currentMarkdown)))
    : 0;

  // Calculate metrics
  let wc = wordCount(currentMarkdown);
  let flesch = fleschReadingEase(currentMarkdown);

  // Check if passes
  const passes =
    wc >= minWordCount &&
    wc <= maxWordCount &&
    flesch >= minFlesch &&
    flesch <= maxFlesch &&
    similarity < maxSimilarity;

  if (passes) {
    return {
      passed: true,
      wordCount: wc,
      flesch,
      similarity,
      markdown: currentMarkdown,
      status: "passed",
      usageTotals,
    };
  }

  // Attempt one auto-revise
  const reviseResult = await rewriteForReadabilityMarkdown({
    markdown: currentMarkdown,
    targetFlesch: Math.min(65, Math.max(minFlesch + 5, 60)),
    minWords: Math.max(minWordCount, wc - 100), // Don't drop too much
  });

  usageTotals = accumulateUsage(usageTotals, reviseResult.usage);

  if (reviseResult.ok && reviseResult.markdown) {
    currentMarkdown = reviseResult.markdown;
    revised = true;
    wc = wordCount(currentMarkdown);
    flesch = fleschReadingEase(currentMarkdown);

    // Re-check similarity after revise
    const newSimilarity = recentArticles.length
      ? Math.max(...recentArticles.map((a) => jaccardShingleSim(a.content_md, currentMarkdown)))
      : 0;

    const passesAfterRevise =
      wc >= minWordCount &&
      wc <= maxWordCount &&
      flesch >= minFlesch &&
      flesch <= maxFlesch &&
      newSimilarity < maxSimilarity;

    // If still fails and flesch < 50, try simplify rewrite
    if (!passesAfterRevise && flesch < 50) {
      const simplifyResult = await rewriteForReadabilityMarkdown({
        markdown: currentMarkdown,
        targetFlesch: 60,
        minWords: Math.max(minWordCount, wc - 50),
      });

      if (simplifyResult.ok && simplifyResult.markdown) {
        currentMarkdown = simplifyResult.markdown;
        wc = wordCount(currentMarkdown);
        flesch = fleschReadingEase(currentMarkdown);

        const finalSimilarity = recentArticles.length
          ? Math.max(...recentArticles.map((a) => jaccardShingleSim(a.content_md, currentMarkdown)))
          : 0;

        const passesAfterSimplify =
          wc >= minWordCount &&
          wc <= maxWordCount &&
          flesch >= minFlesch &&
          flesch <= maxFlesch &&
          finalSimilarity < maxSimilarity;

        usageTotals = accumulateUsage(usageTotals, simplifyResult.usage);
        return {
          passed: passesAfterSimplify,
          wordCount: wc,
          flesch,
          similarity: finalSimilarity,
          markdown: currentMarkdown,
          status: passesAfterSimplify ? "revised" : "failed",
          usageTotals,
        };
      }
    }

    return {
      passed: passesAfterRevise,
      wordCount: wc,
      flesch,
      similarity: newSimilarity,
      markdown: currentMarkdown,
      status: passesAfterRevise ? "revised" : "failed",
      usageTotals,
    };
  }

  // If initial revise failed and flesch < 50, try simplify rewrite directly
  if (flesch < 50) {
    const simplifyResult = await rewriteForReadabilityMarkdown({
      markdown: currentMarkdown,
      targetFlesch: 60,
      minWords: Math.max(minWordCount, wc - 50),
    });

    usageTotals = accumulateUsage(usageTotals, simplifyResult.usage);

    if (simplifyResult.ok && simplifyResult.markdown) {
      currentMarkdown = simplifyResult.markdown;
      wc = wordCount(currentMarkdown);
      flesch = fleschReadingEase(currentMarkdown);

      const finalSimilarity = recentArticles.length
        ? Math.max(...recentArticles.map((a) => jaccardShingleSim(a.content_md, currentMarkdown)))
        : 0;

      const passesAfterSimplify =
        wc >= minWordCount &&
        wc <= maxWordCount &&
        flesch >= minFlesch &&
        flesch <= maxFlesch &&
        finalSimilarity < maxSimilarity;

      return {
        passed: passesAfterSimplify,
        wordCount: wc,
        flesch,
        similarity: finalSimilarity,
        markdown: currentMarkdown,
        status: passesAfterSimplify ? "revised" : "failed",
        usageTotals,
      };
    }
  }

  // Revise failed or didn't help
  return {
    passed: false,
    wordCount: wc,
    flesch,
    similarity,
    markdown: currentMarkdown,
    status: "failed",
    usageTotals,
  };
}

