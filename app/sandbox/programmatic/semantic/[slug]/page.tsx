import { getSemanticContext } from "@/lib/sandbox/programmatic/semantic/resolver";

type SemanticPageProps = {
  params: Promise<{ slug: string }>;
};

export default async function SemanticPage({ params }: SemanticPageProps) {
  const { slug } = await params;
  const ctx = getSemanticContext(slug);

  if (!ctx) {
    return (
      <div className="p-6 space-y-4">
        <h1 className="text-2xl font-semibold">Semantic Context</h1>
        <p className="text-sm text-red-400">
          No semantic context found for slug: <span className="font-mono">{slug}</span>
        </p>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      <header className="space-y-2">
        <p className="text-xs uppercase tracking-wide text-emerald-400">
          Sandbox · Semantic Context
        </p>
        <h1 className="text-2xl font-semibold">{ctx.title}</h1>
        <p className="text-sm text-slate-400">
          slug: <span className="font-mono text-slate-200">{ctx.slug}</span>
        </p>
      </header>

      <section className="grid gap-4 md:grid-cols-2">
        <div className="space-y-2">
          <h2 className="text-sm font-semibold text-slate-100">Roles</h2>
          <div className="flex flex-wrap gap-2">
            {ctx.roles.length === 0 ? (
              <p className="text-xs text-slate-500">No roles defined</p>
            ) : (
              ctx.roles.map((role) => (
                <span
                  key={role}
                  className="text-xs rounded-full border border-emerald-500/40 bg-emerald-500/5 px-2 py-1 font-mono"
                >
                  {role}
                </span>
              ))
            )}
          </div>
        </div>

        <div className="space-y-2">
          <h2 className="text-sm font-semibold text-slate-100">Skills</h2>
          <div className="flex flex-wrap gap-2">
            {ctx.skills.length === 0 ? (
              <p className="text-xs text-slate-500">No skills defined</p>
            ) : (
              ctx.skills.map((skill) => (
                <span
                  key={skill}
                  className="text-xs rounded-full border border-sky-500/40 bg-sky-500/5 px-2 py-1 font-mono"
                >
                  {skill}
                </span>
              ))
            )}
          </div>
        </div>

        <div className="space-y-2">
          <h2 className="text-sm font-semibold text-slate-100">Levels</h2>
          <div className="flex flex-wrap gap-2">
            {ctx.levels.length === 0 ? (
              <p className="text-xs text-slate-500">No levels defined</p>
            ) : (
              ctx.levels.map((level) => (
                <span
                  key={level}
                  className="text-xs rounded-full border border-violet-500/40 bg-violet-500/5 px-2 py-1 font-mono"
                >
                  {level}
                </span>
              ))
            )}
          </div>
        </div>

        <div className="space-y-2">
          <h2 className="text-sm font-semibold text-slate-100">Locations</h2>
          <div className="flex flex-wrap gap-2">
            {ctx.locations.length === 0 ? (
              <p className="text-xs text-slate-500">No locations defined</p>
            ) : (
              ctx.locations.map((loc) => (
                <span
                  key={loc}
                  className="text-xs rounded-full border border-amber-500/40 bg-amber-500/5 px-2 py-1 font-mono"
                >
                  {loc}
                </span>
              ))
            )}
          </div>
        </div>
      </section>

      <section className="grid gap-4 md:grid-cols-2">
        <div className="space-y-2">
          <h2 className="text-sm font-semibold text-slate-100">Keywords</h2>
          <div className="flex flex-wrap gap-2">
            {ctx.keywords.length === 0 ? (
              <p className="text-xs text-slate-500">No keywords defined</p>
            ) : (
              ctx.keywords.map((kw) => (
                <span
                  key={kw}
                  className="text-xs rounded-full border border-slate-500/40 bg-slate-500/5 px-2 py-1 font-mono"
                >
                  {kw}
                </span>
              ))
            )}
          </div>
        </div>

        <div className="space-y-2">
          <h2 className="text-sm font-semibold text-slate-100">Related</h2>
          <div className="space-y-1">
            <p className="text-xs font-semibold text-slate-300">Pages</p>
            <div className="flex flex-wrap gap-2 mb-2">
              {ctx.relatedPages.length === 0 ? (
                <p className="text-xs text-slate-500">No related pages</p>
              ) : (
                ctx.relatedPages.map((page) => (
                  <span
                    key={page}
                    className="text-xs rounded-full border border-slate-500/40 bg-slate-500/5 px-2 py-1 font-mono"
                  >
                    {page}
                  </span>
                ))
              )}
            </div>

            <p className="text-xs font-semibold text-slate-300">Roles</p>
            <div className="flex flex-wrap gap-2">
              {ctx.relatedRoles.length === 0 ? (
                <p className="text-xs text-slate-500">No related roles</p>
              ) : (
                ctx.relatedRoles.map((role) => (
                  <span
                    key={role}
                    className="text-xs rounded-full border border-slate-500/40 bg-slate-500/5 px-2 py-1 font-mono"
                  >
                    {role}
                  </span>
                ))
              )}
            </div>
          </div>
        </div>
      </section>

      <section className="space-y-2">
        <h2 className="text-sm font-semibold text-slate-100">Raw SemanticContext</h2>
        <pre className="text-xs bg-slate-900/80 text-slate-100 p-4 rounded-lg overflow-auto border border-slate-700/80">
          {JSON.stringify(ctx, null, 2)}
        </pre>
      </section>
    </div>
  );
}

