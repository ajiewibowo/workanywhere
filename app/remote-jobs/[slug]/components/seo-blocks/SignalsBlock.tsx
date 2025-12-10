// app/remote-jobs/[slug]/components/seo-blocks/SignalsBlock.tsx

interface SignalsBlockProps {
  text: string | null;
}

export function SignalsBlock({ text }: SignalsBlockProps) {
  if (!text) return null;

  // Parse text into bullet points if it contains line breaks
  const lines = text
    .split('\n')
    .map(l => l.trim())
    .filter(l => l.length > 0);

  return (
    <section className="space-y-4">
      <h2 className="wa-seo-heading text-lg sm:text-xl font-semibold text-neutral-900 dark:text-neutral-50 flex items-center gap-2">
        <span>📈</span>
        <span>Market Signals</span>
      </h2>
      <div className="wa-seo-card mt-4 rounded-xl border border-neutral-200/60 bg-white text-neutral-900 shadow-sm p-5">
        {lines.length > 1 ? (
          <ul className="space-y-2">
            {lines.map((line, idx) => (
              <li key={idx} className="flex gap-2 text-neutral-700 dark:text-neutral-200 text-sm leading-relaxed">
                <span className="text-neutral-400 dark:text-neutral-500 mt-0.5">•</span>
                <span>{line}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-neutral-700 dark:text-neutral-200 leading-relaxed whitespace-pre-wrap">{text}</p>
        )}
      </div>
    </section>
  );
}
