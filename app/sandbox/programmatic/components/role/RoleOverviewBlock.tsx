// app/sandbox/programmatic/components/role/RoleOverviewBlock.tsx

type OverviewData = {
  title: string | null;
  summary: string | null;
} | null;

export default function RoleOverviewBlock({ data }: { data: OverviewData }) {
  if (!data || (!data.title && !data.summary)) return null;

  return (
    <section className="space-y-2 mb-6">
      <h2 className="text-xl font-semibold text-gray-900">Role Overview</h2>
      {data.title && (
        <h3 className="text-lg font-medium text-gray-800">{data.title}</h3>
      )}
      {data.summary && (
        <p className="text-gray-700 leading-relaxed">{data.summary}</p>
      )}
    </section>
  );
}
