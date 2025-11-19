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

interface AiSourcePoint {
  source: string;
  visitors: number;
  percentage: number;
}

interface AiReferralsBarChartProps {
  data: AiSourcePoint[];
}

export function AiReferralsBarChart({ data }: AiReferralsBarChartProps) {
  const chartData = data.map((item) => ({
    name: item.source,
    visitors: item.visitors,
  }));

  return (
    <Card className="h-[320px]">
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-medium">
          AI referrals (current period)
        </CardTitle>
      </CardHeader>
      <CardContent className="h-full">
        <div className="h-[260px]">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
              <XAxis dataKey="name" tickMargin={8} />
              <YAxis tickMargin={8} allowDecimals={false} />
              <Tooltip
                formatter={(value: any) => [`${value} visitors`, "Visitors"]}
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
              <Bar dataKey="visitors" fill="currentColor" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  );
}

