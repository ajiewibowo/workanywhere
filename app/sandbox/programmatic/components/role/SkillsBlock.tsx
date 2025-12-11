// app/sandbox/programmatic/components/role/SkillsBlock.tsx

export default function SkillsBlock({ data }: { data: string[] | null }) {
  if (!data?.length) return null;

  return (
    <section className="mb-6">
      <h3 className="text-lg font-semibold text-gray-900 mb-2">Key Skills</h3>
      <ul className="list-disc list-inside space-y-1 text-gray-700">
        {data.map((s) => (
          <li key={s}>{s}</li>
        ))}
      </ul>
    </section>
  );
}
