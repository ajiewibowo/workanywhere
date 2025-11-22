"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";
import { Card, CardHeader, CardTitle, CardContent } from "@/app/components/ui/card";
import { COMPETITOR_LABELS } from "@/lib/competitorInsights";

interface CompetitorChartData {
  competitor: string;
  sitemapUrls: number;
  jobPostings: number;
}

interface CompetitorComparisonChartProps {
  data: CompetitorChartData[];
}

// Utility function to normalize values using min-max normalization
function normalizeValues(data: CompetitorChartData[], field: keyof Pick<CompetitorChartData, 'sitemapUrls' | 'jobPostings'>): number[] {
  const values = data.map((d) => d[field]);
  const max = Math.max(...values);
  const min = Math.min(...values);

  // Edge case: prevent divide-by-zero
  if (max === min) {
    return data.map(() => 50); // all same
  }

  return values.map((v) => {
    // min-max normalization: scale 0–100
    return ((v - min) / (max - min)) * 100;
  });
}

export function CompetitorComparisonChart({ data }: CompetitorComparisonChartProps) {
  // Compute normalized values for chart display
  const urlNorm = normalizeValues(data, "sitemapUrls");
  const jobNorm = normalizeValues(data, "jobPostings");

  // Transform data to use proper labels and include both normalized and real values
  const chartData = data.map((item, index) => ({
    competitorLabel: COMPETITOR_LABELS[item.competitor] || item.competitor,
    // Normalized values for chart bars
    sitemapUrls: urlNorm[index],
    jobPostings: jobNorm[index],
    // Real values for tooltip
    sitemapUrlsReal: item.sitemapUrls,
    jobPostingsReal: item.jobPostings,
  }));

  return (
    <Card className="h-[420px]">
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-medium">
          Competitor Comparison: URLs vs JobPosting Schema
        </CardTitle>
      </CardHeader>
      <CardContent className="h-full">
        <div className="h-[360px]">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
              <XAxis
                dataKey="competitorLabel"
                tickMargin={8}
                angle={-45}
                textAnchor="end"
                height={80}
              />
              <YAxis
                tickMargin={8}
                allowDecimals={false}
                stroke="#64748b"
                domain={[0, 100]}
                tickFormatter={(v) => `${v}`}
              />
              <Tooltip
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
                formatter={(value, name, props) => {
                  if (name === "Sitemap URLs") {
                    return [`${props.payload.sitemapUrlsReal.toLocaleString()}`, "Sitemap URLs"];
                  }
                  if (name === "JobPosting Blocks") {
                    return [`${props.payload.jobPostingsReal.toLocaleString()}`, "JobPosting Schema"];
                  }
                  return value;
                }}
              />
              <Legend
                wrapperStyle={{
                  paddingTop: "10px",
                }}
              />
              <Bar
                dataKey="sitemapUrls"
                fill="#3b82f6"
                radius={[4, 4, 0, 0]}
                name="Sitemap URLs"
              />
              <Bar
                dataKey="jobPostings"
                fill="#10b981"
                radius={[4, 4, 0, 0]}
                name="JobPosting Blocks"
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  );
}
