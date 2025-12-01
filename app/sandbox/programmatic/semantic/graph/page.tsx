import { buildKnowledgeGraph } from "@/lib/sandbox/programmatic/graph/graph";

export default async function GraphPage() {
  const graph = buildKnowledgeGraph({
    limit: 10,
    minScore: 0.15,
    embeddingWeight: 0.7,
    overlapWeight: 0.3,
  });

  return (
    <div className="p-6 space-y-6">
      <header className="space-y-2">
        <p className="text-xs uppercase tracking-wide text-emerald-400">
          Sandbox · Knowledge Graph v1
        </p>
        <h1 className="text-2xl font-semibold">Knowledge Graph</h1>
        <p className="text-sm text-slate-400">
          Combined Discovery Engine overlap + Embedding similarity
        </p>
        <p className="text-xs text-slate-500">
          Generated at: <span className="font-mono">{graph.generatedAt}</span>
        </p>
        <p className="text-xs text-slate-500">
          Total nodes: <span className="font-mono">{graph.nodes.length}</span>
        </p>
      </header>

      <section className="space-y-4">
        <div className="space-y-2">
          <h2 className="text-sm font-semibold text-slate-100">
            Graph Structure
          </h2>
          <p className="text-xs text-slate-400">
            Each node shows top related roles with combined scores:
          </p>
          <ul className="text-xs text-slate-400 list-disc list-inside space-y-1 ml-4">
            <li>
              <span className="font-mono text-sky-400">combinedScore</span> = (
              <span className="font-mono text-emerald-400">embeddingSimilarity</span> × 0.7) + (
              <span className="font-mono text-amber-400">overlapScore</span> × 0.3)
            </li>
            <li>
              <span className="font-mono text-emerald-400">embeddingSimilarity</span>: Cosine
              similarity from embeddings (normalized to 0-1)
            </li>
            <li>
              <span className="font-mono text-amber-400">overlapScore</span>: Jaccard similarity
              from Discovery Engine (skills + keywords)
            </li>
          </ul>
        </div>
      </section>

      <section className="space-y-6">
        <h2 className="text-sm font-semibold text-slate-100">Adjacency List</h2>
        
        <div className="space-y-4">
          {graph.nodes.map((node) => (
            <div
              key={node.slug}
              className="border border-slate-700/80 rounded-lg p-4 bg-slate-900/40 space-y-3"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-slate-100 font-mono">
                  {node.slug}
                </h3>
                <span className="text-xs text-slate-500">
                  {node.related.length} related
                </span>
              </div>

              {node.related.length === 0 ? (
                <p className="text-xs text-slate-500">No related roles found</p>
              ) : (
                <div className="space-y-2">
                  {node.related.map((edge) => (
                    <div
                      key={edge.slug}
                      className="flex items-center justify-between p-2 bg-slate-800/40 rounded border border-slate-700/60"
                    >
                      <div className="flex-1">
                        <span className="text-xs font-mono text-slate-200">
                          {edge.slug}
                        </span>
                      </div>
                      <div className="flex items-center gap-4 text-xs">
                        <div className="flex flex-col items-end">
                          <span className="text-slate-500">combined</span>
                          <span className="font-mono text-slate-100 font-semibold">
                            {edge.combinedScore.toFixed(3)}
                          </span>
                        </div>
                        <div className="flex flex-col items-end">
                          <span className="text-emerald-400">embedding</span>
                          <span className="font-mono text-emerald-300">
                            {edge.embeddingSimilarity.toFixed(3)}
                          </span>
                        </div>
                        <div className="flex flex-col items-end">
                          <span className="text-amber-400">overlap</span>
                          <span className="font-mono text-amber-300">
                            {edge.overlapScore.toFixed(3)}
                          </span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      </section>

      <section className="space-y-2">
        <h2 className="text-sm font-semibold text-slate-100">Raw Graph JSON</h2>
        <pre className="text-xs bg-slate-900/80 text-slate-100 p-4 rounded-lg overflow-auto border border-slate-700/80 max-h-96">
          {JSON.stringify(graph, null, 2)}
        </pre>
      </section>
    </div>
  );
}

