import type { SourceBreakdownRow } from "@/lib/intel/jobs";

export function SourceBreakdownTable({ data }: { data: SourceBreakdownRow[] }) {
  if (!data.length) {
    return <p className="text-sm text-muted-foreground">No data.</p>;
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead className="border-b border-border text-muted-foreground">
          <tr>
            <th className="py-2 pr-4 text-left">Source</th>
            <th className="py-2 pr-4 text-right">Open jobs</th>
            <th className="py-2 text-right">New jobs (30d)</th>
          </tr>
        </thead>
        <tbody>
          {data.map((row) => (
            <tr key={row.source} className="border-b border-border/60 last:border-0">
              <td className="py-2 pr-4">{row.source}</td>
              <td className="py-2 pr-4 text-right font-mono">
                {row.openJobs}
              </td>
              <td className="py-2 text-right font-mono">
                {row.newJobs30d}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

