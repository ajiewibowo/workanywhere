// app/remote-jobs/[slug]/components/seo-blocks/InsightsBlock.tsx

interface InsightsBlockProps {
  insights: string | null;
  longForm: string | null;
}

export function InsightsBlock({ insights, longForm }: InsightsBlockProps) {
  // Prefer longForm if available, otherwise use insights
  const content = longForm || insights;
  if (!content) return null;

  return (
    <section className="space-y-4">
      <h2 className="text-xl font-semibold">Deep Dive Insights</h2>
      <div className="rounded-xl bg-wa-surface-2 p-4 border border-wa-surface-3">
        <div className="prose prose-sm max-w-none text-wa-text-secondary">
          <p className="text-sm whitespace-pre-wrap">{content}</p>
        </div>
      </div>
    </section>
  );
}
