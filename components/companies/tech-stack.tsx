import type { CompanyTechStack } from '@/lib/companies/getCompanyWithInsights';
import {
  Cpu,
  Monitor,
  Server,
  Database,
  Cloud,
  Settings2,
  BrainCircuit,
  Wrench,
  Info,
} from "lucide-react";

interface TechStackProps {
  techStack: CompanyTechStack;
}

export function CompanyTechStack({ techStack }: TechStackProps) {
  const categories = [
    {
      key: "primaryTech",
      label: "Primary Tech",
      icon: Cpu,
      items: techStack.primaryTech,
    },
    {
      key: "frontend",
      label: "Frontend",
      icon: Monitor,
      items: techStack.frontend,
    },
    {
      key: "backend",
      label: "Backend",
      icon: Server,
      items: techStack.backend,
    },
    {
      key: "database",
      label: "Database",
      icon: Database,
      items: techStack.database,
    },
    {
      key: "infra",
      label: "Infra",
      icon: Cloud,
      items: techStack.infra,
    },
    {
      key: "devops",
      label: "DevOps",
      icon: Settings2,
      items: techStack.devops,
    },
    {
      key: "dataMl",
      label: "Data & ML",
      icon: BrainCircuit,
      items: techStack.dataMl,
    },
    {
      key: "tools",
      label: "Tools",
      icon: Wrench,
      items: techStack.tools,
    },
  ] as const;

  const hasAnyTech = categories.some(
    (category) => category.items && category.items.length > 0,
  );

  if (!hasAnyTech) {
    return null;
  }

  return (
    <section className="mt-10">
      <h2 className="text-xl font-semibold mb-4">Tech Stack</h2>

      <div className="space-y-3">
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {categories
            .filter((category) => category.items && category.items.length > 0)
            .map((category) => {
              const Icon = category.icon;

              return (
                <div
                  key={category.key}
                  className="relative flex flex-col gap-3 rounded-2xl border border-slate-800/80 bg-slate-900/60 px-4 py-3 shadow-[0_0_0_1px_rgba(15,23,42,0.3)]"
                >
                  <div className="flex items-center gap-2">
                    <div className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-800/80">
                      <Icon className="h-4 w-4 text-slate-200" />
                    </div>
                    <div className="text-xs font-semibold uppercase tracking-wide text-slate-300">
                      {category.label}
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {category.items?.map((tech) => (
                      <span
                        key={tech}
                        className="inline-flex items-center gap-1 rounded-full border border-slate-700/80 bg-slate-800/80 px-2.5 py-1 text-xs text-slate-100"
                      >
                        <span className="h-1.5 w-1.5 rounded-full bg-emerald-400/70" />
                        <span>{tech}</span>
                      </span>
                    ))}
                  </div>
                </div>
              );
            })}
        </div>

        <div className="flex items-center gap-2 text-xs text-slate-400">
          <Info className="h-3.5 w-3.5 flex-shrink-0 text-slate-500" />
          <span>
            Tech stack generated automatically from public signals
            {typeof techStack.confidence === "number"
              ? ` (confidence ~${Math.round(techStack.confidence * 100)}%).`
              : " (confidence estimate unavailable)."}
          </span>
        </div>
      </div>
    </section>
  );
}
