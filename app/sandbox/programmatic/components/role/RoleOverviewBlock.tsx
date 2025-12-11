// app/sandbox/programmatic/components/role/RoleOverviewBlock.tsx

type OverviewData = {
  title: string | null;
  summary: string | null;
} | null;

export default function RoleOverviewBlock({ data }: { data: OverviewData }) {
  if (!data || (!data.title && !data.summary)) return null;

  return (
    <section className="space-y-2 mb-6">
      {data.title && (
        <h2 className="text-xl font-semibold text-gray-900">{data.title}</h2>
      )}
      {data.summary && (
        <p className="text-gray-700 leading-relaxed">{data.summary}</p>
      )}
    </section>
  );
}
