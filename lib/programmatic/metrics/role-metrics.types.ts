export interface RoleMetrics {
  slug: string;
  activeJobsCount: number;
  jobsLast30Days: number;
  dominantTech: string | null;
  trendLabel: "rising" | "flat" | "falling";
  updated_at?: string;
}
