import { getSemanticContext } from "@/lib/sandbox/programmatic/semantic/resolver";
import { findRelatedRolesByOverlap } from "@/lib/sandbox/programmatic/discovery/discovery";

type RelatedRolesPageProps = {
  params: Promise<{ slug: string }>;
};

export default async function RelatedRolesPage({
  params,
}: RelatedRolesPageProps) {
  const { slug } = await params;
  const sourceContext = getSemanticContext(slug);

  // Handle case: slug tidak ditemukan
  if (!sourceContext) {
    return (
      <div className="p-6 space-y-4">
        <header className="space-y-2">
          <p className="text-xs uppercase tracking-wide text-red-400">
            Sandbox · Discovery Engine
          </p>
          <h1 className="text-2xl font-semibold">Related Roles</h1>
        </header>
        <div className="p-4 border border-red-500/40 bg-red-500/5 rounded-lg">
          <p className="text-sm text-red-400">
            Slug tidak ditemukan di SemanticContext sandbox.
          </p>
          <p className="text-xs text-slate-400 mt-2">
            Slug: <span className="font-mono text-slate-200">{slug}</span>
          </p>
        </div>
      </div>
    );
  }

  // Find related roles using discovery engine
  const relatedRoles = findRelatedRolesByOverlap(slug);

  return (
    <div className="p-6 space-y-6">
      <header className="space-y-2">
        <p className="text-xs uppercase tracking-wide text-emerald-400">
          Sandbox · Discovery Engine
        </p>
        <h1 className="text-2xl font-semibold">{sourceContext.title}</h1>
        <p className="text-sm text-slate-400">
          slug: <span className="font-mono text-slate-200">{slug}</span>
        </p>
      </header>

      {/* Related Roles Section */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-slate-100">
            Related Roles
          </h2>
          <span className="text-xs text-slate-400">
            {relatedRoles.length} role{relatedRoles.length !== 1 ? "s" : ""}{" "}
            ditemukan
          </span>
        </div>

        {relatedRoles.length === 0 ? (
          <div className="p-4 border border-amber-500/40 bg-amber-500/5 rounded-lg">
            <p className="text-sm text-amber-400">
              Belum ada related roles yang lolos threshold skor.
            </p>
            <p className="text-xs text-slate-400 mt-2">
              Threshold minimum: 0.2 (default)
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {relatedRoles.map((result) => (
              <div
                key={result.slug}
                className="p-4 border border-slate-700/80 bg-slate-900/40 rounded-lg space-y-3"
              >
                <div className="flex items-start justify-between">
                  <div className="space-y-1 flex-1">
                    <h3 className="text-base font-semibold text-slate-100">
                      {result.context.title}
                    </h3>
                    <p className="text-xs text-slate-400">
                      slug:{" "}
                      <span className="font-mono text-slate-200">
                        {result.slug}
                      </span>
                    </p>
                  </div>
                  <div className="text-right">
                    <div className="text-sm font-semibold text-emerald-400">
                      {(result.score * 100).toFixed(1)}%
                    </div>
                    <div className="text-xs text-slate-500">overlap</div>
                  </div>
                </div>

                {/* Overlapping Skills */}
                {result.overlappingSkills.length > 0 ? (
                  <div className="space-y-2">
                    <p className="text-xs font-semibold text-slate-300">
                      Overlapping Skills ({result.overlappingSkills.length})
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {result.overlappingSkills.map((skill) => (
                        <span
                          key={skill}
                          className="text-xs rounded-full border border-sky-500/40 bg-sky-500/5 px-2 py-1 font-mono"
                        >
                          {skill}
                        </span>
                      ))}
                    </div>
                  </div>
                ) : (
                  <p className="text-xs text-slate-500">
                    Tidak ada overlapping skills
                  </p>
                )}

                {/* Quick context preview */}
                <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-700/40">
                  <div>
                    <p className="text-xs text-slate-500 mb-1">Skills</p>
                    <p className="text-xs text-slate-400">
                      {result.context.skills.length} skill
                      {result.context.skills.length !== 1 ? "s" : ""}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-500 mb-1">Keywords</p>
                    <p className="text-xs text-slate-400">
                      {result.context.keywords.length} keyword
                      {result.context.keywords.length !== 1 ? "s" : ""}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Raw JSON Section */}
      <section className="space-y-2">
        <h2 className="text-sm font-semibold text-slate-100">
          Raw Discovery Results
        </h2>
        <pre className="text-xs bg-slate-900/80 text-slate-100 p-4 rounded-lg overflow-auto border border-slate-700/80">
          {JSON.stringify(
            {
              source: {
                slug: sourceContext.slug,
                title: sourceContext.title,
              },
              relatedRoles,
            },
            null,
            2
          )}
        </pre>
      </section>
    </div>
  );
}

