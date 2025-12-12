// lib/programmatic/block-composer/seo/KeywordSeoBlocks.tsx
// CONDITIONAL SEO blocks - ONLY shown on keyword pages (pageType === "keyword")

interface KeywordSeoBlocksProps {
  keywordLabel: string
  canonicalRole: string
}

export function KeywordSeoBlocks({
  keywordLabel,
  canonicalRole
}: KeywordSeoBlocksProps) {
  const roleDisplayName = canonicalRole
    .split("-")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ")

  return (
    <section className="mt-12 space-y-6 border-t border-slate-800 pt-8">
      <div className="space-y-3">
        <h2 className="text-lg md:text-xl font-semibold tracking-tight text-slate-100">
          More About {keywordLabel}
        </h2>

        <p className="text-sm md:text-base text-slate-300 leading-relaxed">
          This page highlights remote job opportunities related to{" "}
          <span className="font-medium text-slate-100">
            {keywordLabel.toLowerCase()}
          </span>
          , including role variations, common skill requirements, and hiring
          trends across the remote work market.
        </p>
      </div>

      <div className="space-y-3">
        <h3 className="text-sm font-semibold text-slate-200 uppercase tracking-wide">
          What You&apos;ll Find Here
        </h3>

        <ul className="space-y-2.5 text-sm text-slate-300">
          <li className="flex items-start gap-3">
            <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-emerald-400 flex-shrink-0" />
            <span>
              Common career paths and role variations related to{" "}
              {keywordLabel.toLowerCase()}
            </span>
          </li>
          <li className="flex items-start gap-3">
            <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-emerald-400 flex-shrink-0" />
            <span>
              Skills and technologies frequently required for {roleDisplayName}{" "}
              positions
            </span>
          </li>
          <li className="flex items-start gap-3">
            <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-emerald-400 flex-shrink-0" />
            <span>
              Market insights on salary ranges, hiring trends, and remote work
              opportunities
            </span>
          </li>
          <li className="flex items-start gap-3">
            <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-emerald-400 flex-shrink-0" />
            <span>
              How this specialization differs from other remote {roleDisplayName}{" "}
              roles
            </span>
          </li>
        </ul>
      </div>

      <div className="rounded-xl bg-[#02081f] border border-slate-800 px-5 py-4">
        <p className="text-xs text-slate-400 leading-relaxed">
          <strong className="text-slate-300 font-medium">Note:</strong> This is
          a specialized view of our{" "}
          <a
            href={`/remote-jobs/${canonicalRole}`}
            className="text-emerald-400 hover:text-emerald-300 underline underline-offset-2 transition-colors"
          >
            {roleDisplayName}
          </a>{" "}
          role page, filtered to show opportunities specifically matching{" "}
          {keywordLabel.toLowerCase()}. For the complete overview and all
          related positions, visit the main role page.
        </p>
      </div>
    </section>
  )
}
