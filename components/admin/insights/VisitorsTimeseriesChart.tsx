"use client";

import {
  Line,
  LineChart,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import { Card, CardHeader, CardTitle, CardContent } from "@/app/components/ui/card";

import type { PlausibleTimeseriesPoint, PlausiblePeriod } from "@/lib/analytics/plausible";

interface VisitorsTimeseriesChartProps {
  data: PlausibleTimeseriesPoint[];
  period: PlausiblePeriod;
}

function formatXAxisLabel(value: string, period: PlausiblePeriod) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;

  if (period === "24h") {
    return date.toLocaleTimeString("en-US", {
      hour: "2-digit",
      minute: "2-digit",
    });
  }

  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
  });
}

export function VisitorsTimeseriesChart({
  data,
  period,
}: VisitorsTimeseriesChartProps) {
  return (
    <Card className="h-[320px]">
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-medium">Traffic over time</CardTitle>
      </CardHeader>
      <CardContent className="h-full">
        <div className="h-[260px]">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={data}>
              <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
              <XAxis
                dataKey="date"
                tickFormatter={(value) => formatXAxisLabel(value, period)}
                tickMargin={8}
                minTickGap={16}
              />
              <YAxis tickMargin={8} allowDecimals={false} />
              <Tooltip
                labelFormatter={(value) => formatXAxisLabel(String(value), period)}
                formatter={(value: any) => [`${value} visitors`, "Visitors"]}
                contentStyle={{
                  backgroundColor: "rgba(15, 23, 42, 0.95)", // mirip bg-slate-900
                  border: "1px solid rgba(148, 163, 184, 0.5)", // slate-400/50
                  borderRadius: 8,
                }}
                labelStyle={{
                  color: "#e5e7eb", // text-slate-200
                }}
                itemStyle={{
                  color: "#e5e7eb",
                }}
              />
              <Line
                type="monotone"
                dataKey="value"
                stroke="currentColor"
                strokeWidth={2}
                dot={false}
                activeDot={{ r: 4 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  );
}

