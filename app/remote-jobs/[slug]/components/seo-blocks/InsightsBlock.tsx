// app/remote-jobs/[slug]/components/seo-blocks/InsightsBlock.tsx

interface InsightsBlockProps {
  longForm: string | null;
}

export function InsightsBlock({ longForm }: InsightsBlockProps) {
  if (!longForm || longForm.trim().length === 0) return null;

  return (
    <section className="space-y-4">
      <h2 className="wa-seo-heading text-lg sm:text-xl font-semibold text-neutral-900 dark:text-neutral-50">
        Role Overview & Industry Context
      </h2>
      <div className="wa-seo-card mt-4 rounded-xl border border-neutral-200/60 bg-white text-neutral-900 shadow-sm p-5">
        <div className="text-sm text-neutral-700 dark:text-neutral-200 leading-relaxed whitespace-pre-wrap">
          {longForm}
        </div>
      </div>
    </section>
  );
}
