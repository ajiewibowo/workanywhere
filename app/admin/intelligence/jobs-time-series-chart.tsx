"use client";

import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  ResponsiveContainer,
} from "recharts";

type Point = {
  day: string;   // "2025-11-05"
  count: number;
};

function formatFullDate(value: string) {
  if (!value) return "";

  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;

  return d.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

// Tooltip khusus New Jobs
function JobsTooltip(props: any) {
  const { active, payload } = props;
  if (!active || !payload || !payload.length) return null;

  const row = payload[0].payload as Point;

  return (
    <div className="rounded-md border border-border bg-background/95 px-3 py-2 text-xs shadow-lg">
      <div className="font-semibold">{formatFullDate(row.day)}</div>
      <div className="mt-1">
        Count: <span className="font-mono">{row.count}</span>
      </div>
    </div>
  );
}

export function JobsTimeSeriesChart({ data }: { data: Point[] }) {
  const formatTick = (value: string) => {
    if (!value) return "";
    // "2025-11-05" -> "11-05"
    return value.slice(5);
  };

  return (
    <div className="w-full h-64">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart
          data={data}
          margin={{ left: 0, right: 16, top: 8, bottom: 0 }}
        >
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis dataKey="day" tickFormatter={formatTick} />
          <YAxis />
          <Tooltip content={<JobsTooltip />} />
          <Line
            type="monotone"
            dataKey="count"
            stroke="#3b82f6"
            strokeWidth={2}
            dot={false}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
