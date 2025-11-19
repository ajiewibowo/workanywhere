"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import { Card, CardHeader, CardTitle, CardContent } from "@/app/components/ui/card";

import type { PlausibleTimeseriesPoint, PlausiblePeriod } from "@/lib/analytics/plausible";

interface JobClicksTimeseriesChartProps {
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

export function JobClicksTimeseriesChart({
  data,
  period,
}: JobClicksTimeseriesChartProps) {
  return (
    <Card className="h-[320px]">
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-medium">Job clicks over time</CardTitle>
      </CardHeader>
      <CardContent className="h-full">
        <div className="h-[260px]">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data}>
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
                formatter={(value: any) => [`${value} clicks`, "Job clicks"]}
                contentStyle={{
                  backgroundColor: "rgba(15, 23, 42, 0.95)",
                  border: "1px solid rgba(148, 163, 184, 0.5)",
                  borderRadius: 8,
                }}
                labelStyle={{
                  color: "#e5e7eb",
                }}
                itemStyle={{
                  color: "#e5e7eb",
                }}
              />
              <Bar dataKey="value" fill="currentColor" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  );
}

