// lib/programmatic/templates/KeywordRoleTemplate.tsx
// SAFE wrapper for keyword pages - reuses RoleTemplatePremium with SEO safety

import type { KeywordPage } from "../data/keywords-wave1";
import type { RoleContent } from "@/lib/programmatic/ui-mapper/schema";
import RoleTemplatePremium from "./RoleTemplatePremium";

interface KeywordRoleTemplateProps {
  keyword: KeywordPage;
  roleContent: RoleContent;
}

// 🔹 Phase 40 UX Patch: Helper hint for keyword pages
function KeywordOverviewHint({
  canonicalSlug,
  canonicalTitle,
}: {
  canonicalSlug: string;
  canonicalTitle?: string;
}) {
  if (!canonicalSlug) return null;

  const title = canonicalTitle || "View full role details";

  return (
    <div className="max-w-6xl mx-auto px-6 py-4">
      <div className="mt-10 rounded-xl border border-emerald-400/30 bg-emerald-500/10 p-5">
        <div className="mb-1 text-xs font-semibold uppercase tracking-wide text-emerald-400">
          Career insights available
        </div>

        <p className="mb-2 text-sm text-white/90">
          This page provides a high-level overview of this job category. For
          detailed salary trends, career paths, and market insights, visit:
        </p>

        <a
          href={`/remote-jobs/${canonicalSlug}`}
          className="inline-flex items-center gap-1 font-medium text-emerald-300 hover:underline"
        >
          {title}
          <span aria-hidden>→</span>
        </a>
      </div>
    </div>
  );
}

// Map canonical slug to readable title
function getCanonicalTitle(slug: string): string {
  const titleMap: Record<string, string> = {
    "software-engineer": "Software Engineer",
    "product-manager": "Product Manager",
    "data-analyst": "Data Analyst",
    "customer-support": "Customer Support",
    "marketing-manager": "Marketing Manager",
    "account-executive": "Account Executive",
    recruiter: "Recruiter",
    accountant: "Accountant",
    "operations-manager": "Operations Manager",
    "content-writer": "Content Writer",
    "legal-counsel": "Legal Counsel",
    "product-designer": "Product Designer",
  };
  return titleMap[slug] || slug;
}

export default function KeywordRoleTemplate({
  keyword,
  roleContent,
}: KeywordRoleTemplateProps) {
  const canonicalTitle = getCanonicalTitle(keyword.canonicalRole);

  return (
    <>
      {/* SEO SAFETY - NOINDEX by default */}
      <meta name="robots" content="noindex, follow" />

      {/* CANONICAL link to main role page */}
      <link
        rel="canonical"
        href={`https://www.workanywhere.pro/remote-jobs/${keyword.canonicalRole}`}
      />

      {/* Reuse existing premium template */}
      <RoleTemplatePremium roleName={keyword.keywordLabel} content={roleContent} />

      {/* UX Hint: Direct users to canonical page for full insights */}
      <KeywordOverviewHint
        canonicalSlug={keyword.canonicalRole}
        canonicalTitle={canonicalTitle}
      />
    </>
  );
}
