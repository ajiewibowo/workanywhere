// app/remote-jobs/[slug]/components/seo-blocks/SignalsBlock.tsx

interface SignalsBlockProps {
  text: string | null;
}

export function SignalsBlock({ text }: SignalsBlockProps) {
  if (!text) return null;

  return (
    <section className="space-y-4">
      <h2 className="text-xl font-semibold">Market Signals</h2>
      <div className="rounded-xl bg-wa-surface-2 p-4 border border-wa-surface-3">
        <p className="text-sm text-wa-text-secondary whitespace-pre-wrap">{text}</p>
      </div>
    </section>
  );
}
