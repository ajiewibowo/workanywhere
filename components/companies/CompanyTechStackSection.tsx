import { CompanyTechStack } from "@/lib/companies/getCompanyWithInsights";
import { TechCategoryGrid } from "./TechCategoryGrid";

type Props = {
  techStack: CompanyTechStack;
};

export function CompanyTechStackSection({ techStack }: Props) {
  const {
    primaryTech,
    frontend,
    backend,
    database,
    infra,
    devops,
    dataMl,
    tools,
    confidence,
  } = techStack;

  const hasAny =
    (primaryTech && primaryTech.length) ||
    (frontend && frontend.length) ||
    (backend && backend.length) ||
    (database && database.length) ||
    (infra && infra.length) ||
    (devops && devops.length) ||
    (dataMl && dataMl.length) ||
    (tools && tools.length);

  if (!hasAny) return null;

  const confidencePercent =
    typeof confidence === "number" ? Math.round(confidence * 100) : null;

  return (
    <section className="mt-10 space-y-6 rounded-2xl border border-neutral-800 bg-neutral-950/70 p-5 sm:p-6">
      {/* Header */}
      <header className="space-y-1">
        <h2 className="text-xl font-semibold text-neutral-50">Tech Stack</h2>
        <p className="text-sm text-neutral-400">
          Technologies this company commonly uses across product, data, and
          infrastructure.
        </p>
      </header>

      {/* Category Grids - 2 columns on desktop */}
      <div className="grid gap-6 md:grid-cols-2">
        <TechCategoryGrid title="Primary Tech" items={primaryTech} />
        <TechCategoryGrid title="Frontend" items={frontend} />
        <TechCategoryGrid title="Backend" items={backend} />
        <TechCategoryGrid title="Database" items={database} />
        <TechCategoryGrid title="Infrastructure" items={infra} />
        <TechCategoryGrid title="DevOps" items={devops} />
        <TechCategoryGrid title="Data & ML" items={dataMl} />
        <TechCategoryGrid title="Tools" items={tools} />
      </div>

      {/* Footer */}
      <footer className="flex flex-wrap items-center gap-2 text-xs text-neutral-500">
        <span>
          Tech stack generated automatically from public signals and job
          descriptions.
        </span>
        {confidencePercent !== null && (
          <span className="inline-flex items-center rounded-full border border-neutral-800 bg-neutral-900/80 px-2 py-1 text-[11px] text-neutral-300">
            Confidence ~ {confidencePercent}%
          </span>
        )}
      </footer>
    </section>
  );
}
