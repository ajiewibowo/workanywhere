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

interface TopPagePoint {
  path: string;
  visitors: number;
  pageviews: number;
  type: "job" | "outbound" | "knowledge" | "other";
}

interface TopPagesBarChartProps {
  pages: TopPagePoint[];
}

export function TopPagesBarChart({ pages }: TopPagesBarChartProps) {
  const topFive = pages.slice(0, 5);

  const chartData = topFive.map((page) => ({
    name: page.path.length > 30 ? page.path.substring(0, 30) + "..." : page.path,
    visitors: page.visitors,
    fullPath: page.path,
  }));

  return (
    <Card className="h-[320px]">
      <CardHeader className="pb-2 flex flex-row items-center justify-between">
        <CardTitle className="text-sm font-medium">Top pages (by visitors)</CardTitle>
      </CardHeader>
      <CardContent className="h-full">
        <div className="h-[260px]">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={chartData}
              layout="vertical"
              margin={{ left: 80 }}
            >
              <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
              <XAxis
                type="number"
                tickMargin={8}
                allowDecimals={false}
              />
              <YAxis
                type="category"
                dataKey="name"
                tickMargin={8}
                width={260}
              />
              <Tooltip
                formatter={(value: any, payload: any) => {
                  const fullPath = payload?.[0]?.payload?.fullPath || value;
                  return [`${value} visitors`, fullPath];
                }}
                labelFormatter={(value) => value}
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
              <Bar
                dataKey="visitors"
                fill="currentColor"
                radius={[0, 4, 4, 0]}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  );
}

