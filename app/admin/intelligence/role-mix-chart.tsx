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

type RolePoint = {
  family: string; // "Engineering"
  value: number;  // 610
};

function RoleTooltip(props: any) {
  const { active, payload } = props;
  if (!active || !payload || !payload.length) return null;

  const row = payload[0].payload as RolePoint;

  return (
    <div className="rounded-md border border-border bg-background/95 px-3 py-2 text-xs shadow-lg">
      <div className="font-semibold">{row.family}</div>
      <div className="mt-1">
        <span className="font-mono">{row.value}</span> jobs
      </div>
    </div>
  );
}

export function RoleMixChart({ data }: { data: RolePoint[] }) {
  return (
    <div className="w-full h-72">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={data}
          margin={{ left: 0, right: 16, top: 8, bottom: 0 }}
        >
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis dataKey="family" />
          <YAxis />
          <Tooltip content={<RoleTooltip />} />
          <Bar dataKey="value" fill="#10b981" />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
