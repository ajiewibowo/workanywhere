/**
 * Insights Narrative Generator
 * 
 * Generate human-readable summary text from insights data.
 * Currently rule-based template, with TODO for LLM enhancement.
 */

import type { InsightsSummary } from "./insightsSummary";

export interface InsightsNarrativeOptions {
  locale?: "id" | "en";
}

/**
 * Format number with locale
 */
function formatNumber(n: number, locale: string = "id-ID"): string {
  return new Intl.NumberFormat(locale).format(n);
}

/**
 * Format percentage change (from fraction to percentage string)
 */
function formatChangePct(changePct: number): string {
  const sign = changePct >= 0 ? "+" : "";
  const pct = (changePct * 100).toFixed(1);
  return `${sign}${pct}%`;
}

/**
 * Truncate URL for display
 */
function truncateUrl(url: string, maxLength: number = 50): string {
  if (url.length <= maxLength) return url;
  return url.substring(0, maxLength - 3) + "...";
}

/**
 * Generate insights narrative (rule-based template)
 * 
 * TODO: if LLM client available, we can enhance this narrative using AI.
 * For now, keep it deterministic.
 */
export function generateInsightsNarrative(
  summary: InsightsSummary,
  options: InsightsNarrativeOptions = { locale: "en" }
): string {
  const locale = options.locale ?? "en";
  const isId = locale === "id";

  const { current, deltas, topSources, aiReferrers, topPages, dominantSource, bestPerformingPage } = summary;

  // Format numbers based on locale
  const fmt = (n: number) => formatNumber(n, isId ? "id-ID" : "en-US");
  const fmtPct = (n: number) => formatChangePct(n);

  const parts: string[] = [];

  // Period label
  const periodLabel =
    summary.period === "24h"
      ? "last 24 hours"
      : summary.period === "7d"
      ? "last 7 days"
      : "last 30 days";

  // Main metrics with changes
  const visitorsText = `WorkAnywhere received ${fmt(current.visitors)} visitors`;
  const visitorsChange = deltas
    ? ` (${fmtPct(deltas.visitorsChangePct)} compared to previous period)`
    : "";

  const jobClicksText = `${fmt(current.jobClicks)} job clicks`;
  const jobClicksChange = deltas ? ` (${fmtPct(deltas.jobClicksChangePct)})` : "";

  const ctrText =
    current.ctr > 0 ? `CTR is ${(current.ctr * 100).toFixed(1)}%` : "";
  const ctrChange =
    deltas && current.ctr > 0
      ? ` (${deltas.ctrChangePct >= 0 ? "up" : "down"} ${fmtPct(Math.abs(deltas.ctrChangePct))})`
      : "";

  // Build main summary (English default)
  if (isId) {
    // Indonesian version (optional, kept for backward compatibility)
    const idPeriodLabel =
      summary.period === "24h"
        ? "24 jam terakhir"
        : summary.period === "7d"
        ? "7 hari terakhir"
        : "30 hari terakhir";
    parts.push(
      `🔥 Dalam ${idPeriodLabel}, WorkAnywhere mendapatkan ${fmt(current.visitors)} visitors${visitorsChange} dengan ${jobClicksText}${jobClicksChange}.`
    );
    if (ctrText) {
      parts.push(
        `CTR ${(current.ctr * 100).toFixed(1)}%${ctrChange ? ` (${deltas!.ctrChangePct >= 0 ? "naik" : "turun"} ${fmtPct(Math.abs(deltas!.ctrChangePct))})` : ""}.`
      );
    }
  } else {
    // English version (default)
    parts.push(
      `🔥 In the ${periodLabel}, ${visitorsText}${visitorsChange} with ${jobClicksText}${jobClicksChange}.`
    );
    if (ctrText) {
      parts.push(`${ctrText}${ctrChange}.`);
    }
  }

  // Top sources
  if (topSources.length > 0) {
    const topSourcesList = topSources
      .slice(0, 3)
      .map((s) => {
        const share =
          current.visitors > 0 ? (s.visitors / current.visitors) * 100 : 0;
        return `${s.name} (${share.toFixed(0)}%)`;
      })
      .join(", ");

    if (isId) {
      parts.push(`Sumber traffic utama: ${topSourcesList}.`);
    } else {
      parts.push(`Main traffic source: ${topSourcesList}.`);
    }
  }

  // AI referrers
  if (aiReferrers.totalVisitors > 0 && aiReferrers.items.length > 0) {
    const topAiSource = aiReferrers.items[0];
    if (isId) {
      parts.push(
        `AI referrals: ${fmt(aiReferrers.totalVisitors)} visitors, terutama dari ${topAiSource.source} (${(topAiSource.sharePct * 100).toFixed(1)}%).`
      );
    } else {
      parts.push(
        `AI referrals: ${fmt(aiReferrers.totalVisitors)} visitors, mainly from ${topAiSource.source} (${(topAiSource.sharePct * 100).toFixed(1)}%).`
      );
    }
  }

  // Best performing page
  if (bestPerformingPage) {
    const pageUrl = truncateUrl(bestPerformingPage.url);
    if (isId) {
      parts.push(
        `Halaman dengan performa terbaik: ${pageUrl} dengan ${fmt(bestPerformingPage.visitors)} visitors.`
      );
    } else {
      parts.push(
        `Best performing page: ${pageUrl} with ${fmt(bestPerformingPage.visitors)} visitors.`
      );
    }
  }

  // Conclusion / insight
  const insights: string[] = [];

  if (deltas) {
    if (deltas.visitorsChangePct > 0.1) {
      insights.push(isId ? "traffic naik signifikan" : "significant traffic increase");
    } else if (deltas.visitorsChangePct < -0.1) {
      insights.push(isId ? "traffic turun" : "traffic decrease");
    }

    if (deltas.jobClicksChangePct > 0.2) {
      insights.push(isId ? "job clicks meningkat kuat" : "strong job clicks growth");
    }

    if (deltas.ctrChangePct > 0.1) {
      insights.push(isId ? "CTR membaik" : "improving CTR");
    }
  }

  if (dominantSource) {
    if (dominantSource.toLowerCase().includes("google")) {
      insights.push(isId ? "SEO Google masih kuat" : "strong Google SEO");
    }
  }

  if (aiReferrers.totalVisitors > 0 && aiReferrers.items.length > 0) {
    insights.push(isId ? "AI referrals aktif" : "active AI referrals");
  }

  if (insights.length > 0) {
    const insightsText = insights.join(", ");
    if (isId) {
      parts.push(`Kesimpulan: ${insightsText}.`);
    } else {
      parts.push(`Conclusion: ${insightsText}.`);
    }
  }

  return parts.join("\n");
}

