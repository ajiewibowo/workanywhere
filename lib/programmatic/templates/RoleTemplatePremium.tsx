// lib/programmatic/templates/RoleTemplatePremium.tsx
import { RoleContent } from "@/lib/programmatic/ui-mapper/schema";

interface RoleTemplatePremiumProps {
  roleName: string;
  content: RoleContent;
}

export default function RoleTemplatePremium({
  roleName,
  content
}: RoleTemplatePremiumProps) {
  const {
    overview,
    responsibilities,
    skills,
    marketFacts,
    marketSignals,
    relatedRoles,
    salary
  } = content;

  const salaryMin = salary?.min ?? marketFacts?.salaryMin;
  const salaryMax = salary?.max ?? marketFacts?.salaryMax;
  const salaryRegion =
    salary?.region ?? marketFacts?.region ?? "Global remote";

  const primaryTags: string[] = (marketFacts?.tags as string[]) ?? [];
  const keySkills = skills?.slice(0, 10) ?? [];

  return (
    <div className="w-full min-h-screen bg-[#020617] text-gray-100">
      <div className="max-w-6xl mx-auto px-6 py-12 space-y-10">
        {/* TOP GRID: HERO + SIDE PANEL */}
        <div className="grid gap-10 lg:grid-cols-[minmax(0,2.2fr)_minmax(0,1.3fr)] items-start">
          {/* LEFT COLUMN */}
          <div className="space-y-8">
            {/* HERO */}
            <section className="space-y-4">
              <h1 className="text-4xl md:text-5xl font-extrabold tracking-tight">
                {roleName}
              </h1>
              <p className="text-base md:text-lg text-gray-300 leading-relaxed max-w-2xl">
                {overview ||
                  "This role helps build and scale modern, remote-friendly products and systems."}
              </p>

              {/* HERO TAGS (Remote-friendly, Level, etc.) */}
              {(primaryTags?.length ?? 0) > 0 && (
                <div className="flex flex-wrap gap-2">
                  {primaryTags.map((tag, idx) => (
                    <span
                      key={idx}
                      className="inline-flex items-center rounded-full bg-emerald-500/10 text-emerald-300 border border-emerald-500/30 px-3 py-1 text-xs font-medium"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              )}

              {/* KEY SKILLS INLINE ROW */}
              {keySkills.length > 0 && (
                <div className="space-y-2">
                  <p className="text-sm font-medium text-gray-400">
                    Key skills &amp; technologies
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {keySkills.map((skill, idx) => (
                      <span
                        key={idx}
                        className="px-3 py-1 rounded-full bg-sky-500/10 text-sky-100 border border-sky-500/30 text-xs"
                      >
                        {skill}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </section>

            {/* SALARY SNAPSHOT (FULL-WIDTH CARD) */}
            <section className="rounded-2xl bg-[#020929] border border-slate-800 px-6 py-6 md:px-8 md:py-7 space-y-4 shadow-[0_0_0_1px_rgba(15,23,42,0.8)]">
              <p className="text-xs font-semibold tracking-wide text-slate-400 uppercase">
                Salary Snapshot
              </p>
              <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4">
                <div>
                  <p className="text-3xl md:text-4xl font-extrabold text-slate-50">
                    {salaryMin && salaryMax
                      ? `$${salaryMin.toLocaleString()} – $${salaryMax.toLocaleString()}`
                      : "N/A"}
                  </p>
                  <p className="text-sm text-slate-400">
                    per year (USD)
                  </p>
                </div>
                <div className="space-y-2 text-sm text-slate-300">
                  <p className="inline-flex items-center gap-2">
                    <span className="h-2 w-2 rounded-full bg-emerald-400" />
                    {salaryRegion}
                  </p>
                  {marketFacts?.source && (
                    <p className="text-xs text-slate-500">
                      Based on {marketFacts.source}
                    </p>
                  )}
                </div>
              </div>
            </section>

            {/* RESPONSIBILITIES */}
            <section className="space-y-4">
              <h2 className="text-xl md:text-2xl font-semibold">
                Responsibilities
              </h2>
              {responsibilities?.length ? (
                <ul className="grid gap-3 md:grid-cols-2">
                  {responsibilities.map((item, idx) => (
                    <li
                      key={idx}
                      className="rounded-xl bg-[#020617] border border-slate-800 px-4 py-3 text-sm text-slate-200 shadow-sm"
                    >
                      {item}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-slate-500">
                  No responsibilities listed.
                </p>
              )}
            </section>
          </div>

          {/* RIGHT COLUMN — SIGNALS / INSIGHTS */}
          <div className="space-y-6">
            {/* ROLE SIGNALS */}
            <section className="rounded-2xl bg-[#02081f] border border-slate-800 px-6 py-6 space-y-4">
              <p className="text-xs font-semibold tracking-wide text-slate-400 uppercase">
                Role Signals
              </p>
              <div className="space-y-3 text-sm text-slate-300">
                <div className="flex items-center justify-between">
                  <span className="text-slate-400 text-xs">
                    Market Trend
                  </span>
                  <span className="rounded-full bg-emerald-500/10 text-emerald-300 border border-emerald-500/30 px-2 py-0.5 text-xs">
                    {marketFacts?.trendLabel ?? "Stable"}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-400 text-xs">
                    Active Remote Roles
                  </span>
                  <span className="font-semibold">
                    {marketFacts?.activeRoles ?? "—"}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-400 text-xs">
                    Hiring Velocity
                  </span>
                  <span className="font-semibold">
                    {marketFacts?.velocity ?? "N/A"}
                  </span>
                </div>
              </div>
            </section>

            {/* MARKET INSIGHTS (PAKAI marketSignals / facts) */}
            <section className="rounded-2xl bg-[#02081f] border border-slate-800 px-6 py-6 space-y-4">
              <p className="text-xs font-semibold tracking-wide text-slate-400 uppercase">
                Market Insights
              </p>
              <p className="text-sm leading-relaxed text-slate-300">
                {marketSignals ||
                  "Remote demand for this role is healthy across multiple regions and industries."}
              </p>
              {Array.isArray(marketFacts?.topCompanies) &&
                (marketFacts.topCompanies as string[]).length > 0 && (
                  <div className="space-y-2 text-xs">
                    <p className="text-slate-400">Top hiring companies</p>
                    <div className="flex flex-wrap gap-1.5">
                      {(marketFacts.topCompanies as string[]).map(
                        (c: string, idx: number) => (
                          <span
                            key={idx}
                            className="px-2 py-0.5 rounded-full bg-slate-800 text-slate-100 border border-slate-700"
                          >
                            {c}
                          </span>
                        )
                      )}
                    </div>
                  </div>
                )}
            </section>
          </div>
        </div>

        {/* RELATED ROLES SECTION (FULL WIDTH) */}
        <section className="space-y-4">
          <h2 className="text-xl md:text-2xl font-semibold">
            Related Roles
          </h2>
          {relatedRoles?.length ? (
            <div className="grid gap-3 md:grid-cols-2">
              {relatedRoles.map((role, idx) => (
                <div
                  key={idx}
                  className="rounded-2xl bg-[#02081f] border border-slate-800 px-5 py-4 text-sm text-slate-200 shadow-sm hover:border-slate-500 transition-colors"
                >
                  {role}
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-slate-500">
              No related roles available.
            </p>
          )}
        </section>
      </div>
    </div>
  );
}
