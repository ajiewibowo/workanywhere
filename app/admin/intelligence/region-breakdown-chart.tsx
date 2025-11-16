"use client";

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  ResponsiveContainer,
} from "recharts";
import type { RegionBreakdownRow } from "@/lib/intel/jobs";

type Props = {
  data: RegionBreakdownRow[];
};

// Tooltip custom supaya selalu jelas ini region apa
function RegionTooltip(props: any) {
  const { active, payload } = props;

  if (!active || !payload || !payload.length) return null;

  const row = payload[0].payload as RegionBreakdownRow;

  return (
    <div className="rounded-md border border-border bg-background/95 px-3 py-2 text-xs shadow-lg">
      <div className="font-semibold">{row.region}</div>
      <div className="mt-1">
        Open jobs: <span className="font-mono">{row.openJobs}</span>
      </div>
      <div className="text-muted-foreground">
        New jobs (30d): <span className="font-mono">{row.newJobs30d}</span>
      </div>
    </div>
  );
}

export function RegionBreakdownChart({ data }: Props) {
  const sliced = data.slice(0, 10);

  return (
    <div className="w-full h-72">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={sliced}
          margin={{ left: 0, right: 16, top: 8, bottom: 0 }}
        >
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis
            dataKey="region"
            tick={{ fontSize: 11 }}
            // Optional: bisa dipendekin kalau nama region panjang
            // tickFormatter={(value) => value.replace("America", "Am.")}
          />
          <YAxis />
          <Tooltip content={<RegionTooltip />} />
          <Bar dataKey="openJobs" name="Open jobs" fill="#22c55e" />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

