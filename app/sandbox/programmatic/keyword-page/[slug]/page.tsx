import { resolveKeywordToRole } from "@/lib/programmatic/keyword-generator/resolveKeywordToRole";
import { getRoleInsightsData } from "@/lib/programmatic/data/getRoleInsightsData";
import { RoleInsightsSection } from "@/app/remote-jobs/[slug]/components/insights-ui/RoleInsightsSection";
import { ensureRoleEnriched } from "@/lib/programmatic/role/ensureRoleEnriched";
import RoleOverviewBlock from "@/app/sandbox/programmatic/components/role/RoleOverviewBlock";
import SkillsBlock from "@/app/sandbox/programmatic/components/role/SkillsBlock";
import MarketSignalsBlock from "@/app/sandbox/programmatic/components/role/MarketSignalsBlock";
import QuickFactsBlock from "@/app/sandbox/programmatic/components/role/QuickFactsBlock";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { PHASE_37_KEYWORDS } from "@/lib/programmatic/data/phase37-keywords";

// Phase 36 Step 5 – Keyword Page Mapping (Sandbox)

type PageParams = {
  params: Promise<{ slug: string }>;
};

// Metadata for keyword pages (canonical to role page)
export async function generateMetadata({ params }: PageParams): Promise<Metadata> {
  const { slug } = await params;
  const roleSlug = resolveKeywordToRole(slug);

  if (!roleSlug) {
    return {
      title: "Page Not Found",
      robots: { index: false, follow: false },
    };
  }

  return {
    title: `${slug.split("-").map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(" ")} | Remote Jobs`,
    description: `Find remote jobs for ${slug.replace(/-/g, " ")}. Browse curated opportunities.`,
    alternates: {
      canonical: `/remote-jobs/${roleSlug}`,
    },
    robots: {
      index: false, // Don't index keyword pages, only canonical role pages
      follow: true,
    },
  };
}

export default async function KeywordPage({ params }: PageParams) {
  const { slug } = await params;

  // Phase 37 dry-run gate
  if (!PHASE_37_KEYWORDS.includes(slug)) {
    console.warn("[PHASE_37_DRY_RUN] Keyword not in allowed list:", slug);
    notFound();
  }

  console.info("[PHASE_37_DRY_RUN]", {
    keyword: slug,
    allowed: PHASE_37_KEYWORDS.includes(slug),
  });

  // 1) Resolve keywordSlug → canonicalRole
  const roleSlug = resolveKeywordToRole(slug);

  if (!roleSlug) {
    console.warn("[KEYWORD_PAGE] No role match for:", slug);
    notFound();
  }

  console.log("[KEYWORD_PAGE] Resolved:", { keywordSlug: slug, canonicalRole: roleSlug });

  // 2) Ambil role insights data (Canonical)
  const insights = await getRoleInsightsData(roleSlug);

  if (!insights) {
    console.warn("[KEYWORD_PAGE] No insights for role:", roleSlug);
    notFound();
  }

  // Phase 36: Salary data is now normalized in getRoleInsightsData with both min/max and low/high
  // No patching needed here - just pass through insights directly

  // 3) Load enriched data (sama seperti role page)
  const enriched = await ensureRoleEnriched(roleSlug);

  const mappedRole = enriched
    ? {
        overview: {
          title: null,
          summary: enriched.overview || enriched.summary || null,
        },
        skills: enriched.skills || enriched.skill_insights || null,
        signals: null,
        quickfacts: null,
      }
    : {
        overview: null,
        skills: null,
        signals: null,
        quickfacts: null,
      };

  // 4) Render menggunakan layout yang sama dengan role page
  return (
    <>
      {/* Canonical link via metadata */}
      <link rel="canonical" href={`/remote-jobs/${roleSlug}`} />

      {/* Role insights */}
      {insights && <RoleInsightsSection data={insights} />}

      {/* Enriched content blocks */}
      <div className="max-w-screen-xl mx-auto px-4 py-8">
        <div className="space-y-10">
          <RoleOverviewBlock data={mappedRole.overview} />
          <SkillsBlock data={mappedRole.skills} />
          <MarketSignalsBlock data={mappedRole.signals} />
          <QuickFactsBlock data={mappedRole.quickfacts} />
        </div>
      </div>
    </>
  );
}
