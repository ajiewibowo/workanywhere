export interface CronLog {
  id: string;
  cron_name: string;
  status: string;
  payload: Record<string, any> | null;
  duration_ms: number | null;
  created_at: string;
}

export type CronLogRange = "24h" | "7d" | "30d";

export interface CronLogStats {
  cronName: string;
  totalRuns: number;
  successCount: number;
  errorCount: number;
  warnCount: number;
  failRate: number;
  lastRun: CronLog | null;
  avgDuration: number;
}

export interface TimeSeriesDataPoint {
  timestamp: string;
  duration_ms: number;
  cron_name: string;
  status: string;
}

export interface FailRateDataPoint {
  cron_name: string;
  failRate: number; // deprecated, use errorFrequency
  errorFrequency: number; // error count / total runs
  total: number;
  success: number;
  error: number;
  warn: number;
  lastStatus: "success" | "error" | "warning" | "unknown";
  stability: "recovered" | "healthy" | "unstable" | "broken" | "idle";
  displayValue: number; // value to show in chart (may be capped)
  barColor: string; // color for the bar
}

export interface StatusDistribution {
  status: string;
  count: number;
  percentage: number;
}
