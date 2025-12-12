// app/sandbox/programmatic/components/role/QuickFactsBlock.tsx

type QuickFactsData = {
  family: string | null;
  seniority: string | null;
  remoteLevel: string | null;
  category: string | null;
} | null;

export default function QuickFactsBlock({ data }: { data: QuickFactsData }) {
  if (!data) return null;

  const items = [
    { label: "Family", value: data.family },
    { label: "Seniority", value: data.seniority },
    { label: "Remote Level", value: data.remoteLevel },
    { label: "Category", value: data.category },
  ].filter((x) => x.value);

  if (!items.length) return null;

  return (
    <section className="mb-6">
      <h3 className="text-lg font-semibold text-gray-900 mb-2">Quick Facts</h3>
      <ul className="space-y-1 text-gray-700">
        {items.map((i) => (
          <li key={i.label}>
            <span className="font-medium">{i.label}:</span> {i.value}
          </li>
        ))}
      </ul>
    </section>
  );
}
