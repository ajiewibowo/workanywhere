"use client";

import { useState, useEffect, useMemo } from "react";
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from "@/app/components/ui/card";
import { Button } from "@/app/components/ui/button";
import { Input } from "@/app/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/app/components/ui/select";
import { Badge } from "@/app/components/ui/badge";
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";
import { RefreshCw, Power, PowerOff, CheckCircle2, AlertTriangle, XCircle, HelpCircle } from "lucide-react";
import type { CronLog, CronLogRange, FailRateDataPoint, StatusDistribution } from "@/lib/cron/types";

const STATUS_COLORS: Record<string, string> = {
  success: "hsl(142, 76%, 36%)", // green
  error: "hsl(0, 84%, 60%)", // red
  warn: "hsl(38, 92%, 50%)", // yellow
  warning: "hsl(38, 92%, 50%)", // yellow
  other: "hsl(240, 5%, 64%)", // gray
};

const BADGE_VARIANTS: Record<string, "default" | "secondary" | "outline" | "success" | "info" | "warning"> = {
  success: "success",
  error: "warning",
  warn: "warning",
  warning: "warning",
};

type PipelineStageId = "ingest" | "dedup" | "enrich" | "health";

type PipelineStageConfig = {
  id: PipelineStageId;
  label: string;
  cronNames: string[];
};

const PIPELINE_STAGES: PipelineStageConfig[] = [
  {
    id: "ingest",
    label: "INGEST",
    cronNames: [
      "scrape-remotive",
      "scrape-remoteok",
      "scrape-wwr",
      "sync-ats",
      "scripts/sync-ashby",
      "sync-ashby",
    ],
  },
  {
    id: "dedup",
    label: "DEDUP",
    cronNames: ["dedup", "dedup-jobs", "cron/dedup"],
  },
  {
    id: "enrich",
    label: "ENRICH",
    cronNames: ["enrich-jobs", "[ENRICH-JOBS][CLI]"],
  },
  {
    id: "health",
    label: "HEALTH",
    cronNames: ["health", "cron/health"],
  },
];

type PipelineStageStatus = {
  id: PipelineStageId;
  label: string;
  status: string; // success | warning | error | unknown | other
  lastRun: Date | null;
  hadErrorInRange: boolean;
  healthStatus: PipelineHealthStatus; // 3-level health info
};

/**
 * 4-level status untuk Critical Pipeline Status
 * - HEALTHY: semua cron di stage sukses (last run per cron)
 * - DEGRADED: ada mix error & success di antara cron-cron
 * - FAILING: semua cron di stage gagal (last run per cron)
 * - IDLE: tidak ada runs dalam time range
 */
type PipelineHealthLevel = "HEALTHY" | "DEGRADED" | "FAILING" | "IDLE";

type PipelineHealthStatus = {
  level: PipelineHealthLevel;
  statusColor: "green" | "yellow" | "red" | "gray";
  description: string;
};

/**
 * Summary per cron untuk menghitung stage health
 */
type CronSummary = {
  cronName: string;
  lastStatus: string; // success | error | warning
  lastRunAt: Date;
};

const normalizeStatus = (status: string | null | undefined): string => {
  if (!status) return "unknown";
  const s = status.toLowerCase();
  if (s === "warn") return "warning";
  if (s === "success" || s === "error" || s === "warning") return s;
  return "other";
};

/**
 * Hitung health level berdasarkan summary per-cron di satu stage.
 * Logika baru:
 * - HEALTHY: semua cron last status = success
 * - DEGRADED: ada mix (sebagian error, sebagian success)
 * - FAILING: semua cron last status = error
 * - IDLE: tidak ada cron sama sekali di stage ini
 */
const computeStageHealth = (cronSummaries: CronSummary[]): PipelineHealthStatus => {
  const total = cronSummaries.length;

  if (total === 0) {
    return {
      level: "IDLE",
      statusColor: "gray",
      description: "no jobs in the selected time range",
    };
  }

  const failing = cronSummaries.filter((c) => c.lastStatus === "error").length;
  const warning = cronSummaries.filter((c) => c.lastStatus === "warning").length;

  // FAILING: semua cron gagal
  if (failing === total) {
    return {
      level: "FAILING",
      statusColor: "red",
      description: "all jobs are failing in the last 24h",
    };
  }

  // DEGRADED: ada mix error/warning dengan success
  if (failing > 0 || warning > 0) {
    return {
      level: "DEGRADED",
      statusColor: "yellow",
      description: "some jobs had errors in the last 24h",
    };
  }

  // HEALTHY: semua sukses
  return {
    level: "HEALTHY",
    statusColor: "green",
    description: "all jobs ran successfully in the last 24h",
  };
};

/**
 * Helper untuk menghitung error stats per cron dengan logika baru.
 * Menggunakan "last status" untuk menentukan stability, bukan raw fail rate.
 */
const computeCronErrorStats = (allLogsForCron: CronLog[]): Omit<FailRateDataPoint, "cron_name"> => {
  const total = allLogsForCron.length;

  if (total === 0) {
    return {
      failRate: 0,
      errorFrequency: 0,
      total: 0,
      success: 0,
      error: 0,
      warn: 0,
      lastStatus: "unknown",
      stability: "idle",
      displayValue: 0,
      barColor: "hsl(240, 5%, 64%)", // gray
    };
  }

  // Hitung counts
  const errorCount = allLogsForCron.filter((log) => normalizeStatus(log.status) === "error").length;
  const successCount = allLogsForCron.filter((log) => normalizeStatus(log.status) === "success").length;
  const warnCount = allLogsForCron.filter((log) => normalizeStatus(log.status) === "warning").length;

  // Dapatkan last status (run terbaru)
  const sorted = [...allLogsForCron].sort(
    (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
  );
  const lastLog = sorted[0];
  const lastStatus = normalizeStatus(lastLog.status) as "success" | "error" | "warning" | "unknown";

  const errorFrequency = errorCount / total;

  // Tentukan stability berdasarkan last status + error frequency
  let stability: "recovered" | "healthy" | "unstable" | "broken" | "idle";
  let displayValue: number;
  let barColor: string;

  if (lastStatus === "success") {
    if (errorCount === 0) {
      // Fully healthy
      stability = "healthy";
      displayValue = 0;
      barColor = "hsl(142, 76%, 36%)"; // green
    } else {
      // Had errors before, but recovered
      stability = "recovered";
      displayValue = Math.min(errorFrequency * 100, 50); // cap at 50%
      barColor = "hsl(142, 76%, 36%)"; // green
    }
  } else if (lastStatus === "warning" || (successCount > 0 && errorCount > 0)) {
    // Unstable: mix of success and errors
    stability = "unstable";
    displayValue = errorFrequency * 100;
    barColor = "hsl(38, 92%, 50%)"; // yellow
  } else if (errorCount === total) {
    // All runs failed
    stability = "broken";
    displayValue = 100;
    barColor = "hsl(0, 84%, 60%)"; // red
  } else {
    // Fallback
    stability = "unstable";
    displayValue = errorFrequency * 100;
    barColor = "hsl(38, 92%, 50%)"; // yellow
  }

  return {
    failRate: errorFrequency * 100, // keep for backward compat
    errorFrequency,
    total,
    success: successCount,
    error: errorCount,
    warn: warnCount,
    lastStatus,
    stability,
    displayValue,
    barColor,
  };
};

/**
 * Helper untuk mendapatkan visual meta (icon, color) berdasarkan health level
 */
const getHealthLevelMeta = (healthStatus: PipelineHealthStatus) => {
  switch (healthStatus.level) {
    case "HEALTHY":
      return {
        icon: CheckCircle2,
        ringClass: "border-emerald-500/60 bg-emerald-500/10",
        iconClass: "text-emerald-400",
        badgeClass: "bg-emerald-500/20 text-emerald-300 border border-emerald-500/40",
      };
    case "DEGRADED":
      return {
        icon: AlertTriangle,
        ringClass: "border-amber-500/60 bg-amber-500/10",
        iconClass: "text-amber-300",
        badgeClass: "bg-amber-500/20 text-amber-300 border border-amber-500/40",
      };
    case "FAILING":
      return {
        icon: XCircle,
        ringClass: "border-red-500/60 bg-red-500/10",
        iconClass: "text-red-300",
        badgeClass: "bg-red-500/20 text-red-300 border border-red-500/40",
      };
    case "IDLE":
    default:
      return {
        icon: HelpCircle,
        ringClass: "border-zinc-600/60 bg-zinc-700/20",
        iconClass: "text-zinc-400",
        badgeClass: "bg-zinc-700/20 text-zinc-400 border border-zinc-600/40",
      };
  }
};

export function CronDashboardClient() {
  const [logs, setLogs] = useState<CronLog[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);

  // Filters
  const [range, setRange] = useState<CronLogRange>("24h");
  const [selectedCronName, setSelectedCronName] = useState<string>("all");
  const [searchText, setSearchText] = useState("");
  const [autoRefresh, setAutoRefresh] = useState(true);

  // Fetch data
  const fetchLogs = async () => {
    setLoading(true);
    setError(null);

    try {
      const params = new URLSearchParams({ range });
      if (selectedCronName && selectedCronName !== "all") {
        params.set("cron_name", selectedCronName);
      }

      const response = await fetch(`/api/admin/cron-logs?${params.toString()}`);

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ error: "Unknown error" }));
        throw new Error(errorData.error || `HTTP ${response.status}`);
      }

      const data = await response.json();
      setLogs(data.logs || []);
      setLastUpdated(new Date());
    } catch (err) {
      console.error("Failed to fetch cron logs:", err);
      setError(err instanceof Error ? err.message : "Failed to fetch logs");
    } finally {
      setLoading(false);
    }
  };

  // Initial fetch
  useEffect(() => {
    fetchLogs();
  }, [range, selectedCronName]);

  // Auto-refresh
  useEffect(() => {
    if (!autoRefresh) return;

    const interval = setInterval(() => {
      fetchLogs();
    }, 30000); // 30 seconds

    return () => clearInterval(interval);
  }, [autoRefresh, range, selectedCronName]);

  // Filter by search text (client-side)
  const filteredLogs = useMemo(() => {
    if (!searchText.trim()) return logs;
    const lowerSearch = searchText.toLowerCase();
    return logs.filter((log) => log.cron_name.toLowerCase().includes(lowerSearch));
  }, [logs, searchText]);

  // Get unique cron names
  const uniqueCronNames = useMemo(() => {
    const names = new Set(logs.map((log) => log.cron_name));
    return Array.from(names).sort();
  }, [logs]);

  // Calculate last run per cron
  const lastRunsPerCron = useMemo(() => {
    const cronMap = new Map<string, CronLog>();

    // Sort by created_at descending
    const sorted = [...filteredLogs].sort(
      (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
    );

    for (const log of sorted) {
      if (!cronMap.has(log.cron_name)) {
        cronMap.set(log.cron_name, log);
      }
    }

    return Array.from(cronMap.entries())
      .map(([name, log]) => ({ name, log }))
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [filteredLogs]);

  // Runtime trend data (last 200 points)
  const runtimeTrendData = useMemo(() => {
    const sorted = [...filteredLogs]
      .sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime())
      .slice(-200);

    return sorted.map((log) => ({
      timestamp: new Date(log.created_at).toLocaleString("en-US", {
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      }),
      duration: log.duration_ms || 0,
      cronName: log.cron_name,
    }));
  }, [filteredLogs]);

  // Error frequency per cron (menggunakan last status logic)
  const failRateData = useMemo(() => {
    // Group logs by cron name
    const cronLogsMap = new Map<string, CronLog[]>();

    for (const log of filteredLogs) {
      if (!cronLogsMap.has(log.cron_name)) {
        cronLogsMap.set(log.cron_name, []);
      }
      cronLogsMap.get(log.cron_name)!.push(log);
    }

    // Compute error stats for each cron using new logic
    const data: FailRateDataPoint[] = Array.from(cronLogsMap.entries()).map(([cronName, logs]) => {
      const stats = computeCronErrorStats(logs);
      return {
        cron_name: cronName,
        ...stats,
      };
    });

    // Sort by: broken first, then by error frequency
    return data.sort((a, b) => {
      // Broken crons first
      if (a.stability === "broken" && b.stability !== "broken") return -1;
      if (b.stability === "broken" && a.stability !== "broken") return 1;
      // Then unstable
      if (a.stability === "unstable" && b.stability !== "unstable") return -1;
      if (b.stability === "unstable" && a.stability !== "unstable") return 1;
      // Then by error frequency
      return b.errorFrequency - a.errorFrequency;
    });
  }, [filteredLogs]);

  // Status distribution
  const statusDistribution = useMemo(() => {
    const statusMap = new Map<string, number>();

    for (const log of filteredLogs) {
      const status = log.status.toLowerCase();
      const normalizedStatus =
        status === "warn" || status === "warning" ? "warning" : status === "success" || status === "error" ? status : "other";
      statusMap.set(normalizedStatus, (statusMap.get(normalizedStatus) || 0) + 1);
    }

    const total = filteredLogs.length;

    const data: StatusDistribution[] = Array.from(statusMap.entries()).map(([status, count]) => ({
      status,
      count,
      percentage: total > 0 ? parseFloat(((count / total) * 100).toFixed(1)) : 0,
    }));

    return data.sort((a, b) => b.count - a.count);
  }, [filteredLogs]);

  // Critical pipeline status: INGEST → DEDUP → ENRICH → HEALTH
  const pipelineStages: PipelineStageStatus[] = useMemo(() => {
    return PIPELINE_STAGES.map((stage) => {
      // gunakan 'logs' supaya hanya terpengaruh time range, bukan searchText
      const stageLogs = logs.filter((log) =>
        stage.cronNames.some((name) => log.cron_name.includes(name))
      );

      // Buat cron summaries: last status per unique cron di stage ini
      const cronMap = new Map<string, CronLog>();
      const sorted = [...stageLogs].sort(
        (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
      );

      for (const log of sorted) {
        if (!cronMap.has(log.cron_name)) {
          cronMap.set(log.cron_name, log);
        }
      }

      const cronSummaries: CronSummary[] = Array.from(cronMap.values()).map((log) => ({
        cronName: log.cron_name,
        lastStatus: normalizeStatus(log.status),
        lastRunAt: new Date(log.created_at),
      }));

      // Hitung health status berdasarkan cron summaries
      const healthStatus = computeStageHealth(cronSummaries);

      if (cronSummaries.length === 0) {
        return {
          id: stage.id,
          label: stage.label,
          status: "unknown",
          lastRun: null,
          hadErrorInRange: false,
          healthStatus,
        };
      }

      const hadErrorInRange = cronSummaries.some((c) => c.lastStatus === "error");

      // Last run adalah run terbaru dari semua cron di stage ini
      const latestRun = cronSummaries.reduce((latest, curr) => {
        return curr.lastRunAt > latest ? curr.lastRunAt : latest;
      }, new Date(0));

      // Status keseluruhan stage (untuk backward compat, tapi sekarang kita pakai healthStatus)
      const latestStatus = healthStatus.level === "HEALTHY" ? "success" :
                          healthStatus.level === "FAILING" ? "error" :
                          healthStatus.level === "DEGRADED" ? "warning" : "unknown";

      return {
        id: stage.id,
        label: stage.label,
        status: latestStatus,
        lastRun: latestRun.getTime() > 0 ? latestRun : null,
        hadErrorInRange,
        healthStatus,
      };
    });
  }, [logs]);

  const getStatusColor = (status: string): string => {
    const normalized = status.toLowerCase();
    return STATUS_COLORS[normalized] || STATUS_COLORS.other;
  };

  const getStatusBadgeVariant = (status: string): "default" | "secondary" | "outline" | "success" | "info" | "warning" => {
    const normalized = status.toLowerCase();
    return BADGE_VARIANTS[normalized] || "secondary";
  };

  return (
    <main className="max-w-6xl mx-auto px-4 py-10 space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold">Cron Dashboard v1</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Observability untuk semua cron WA.pro (live from cron_logs)
        </p>
      </div>

      {/* Filter Bar */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex flex-col md:flex-row gap-4 items-start md:items-end">
            {/* Search */}
            <div className="flex-1 w-full md:w-auto">
              <label className="text-sm font-medium mb-2 block">Search cron name</label>
              <Input
                placeholder="Search cron name..."
                value={searchText}
                onChange={(e) => setSearchText(e.target.value)}
                className="w-full"
              />
            </div>

            {/* Range Select */}
            <div className="w-full md:w-[180px]">
              <label className="text-sm font-medium mb-2 block">Time range</label>
              <Select value={range} onValueChange={(val) => setRange(val as CronLogRange)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="24h">Last 24 hours</SelectItem>
                  <SelectItem value="7d">Last 7 days</SelectItem>
                  <SelectItem value="30d">Last 30 days</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Cron Name Filter */}
            <div className="w-full md:w-[200px]">
              <label className="text-sm font-medium mb-2 block">Cron filter</label>
              <Select value={selectedCronName} onValueChange={setSelectedCronName}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All crons</SelectItem>
                  {uniqueCronNames.map((name) => (
                    <SelectItem key={name} value={name}>
                      {name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Actions */}
            <div className="flex gap-2">
              <Button onClick={fetchLogs} disabled={loading} variant="outline" size="icon">
                <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
              </Button>
              <Button
                onClick={() => setAutoRefresh(!autoRefresh)}
                variant={autoRefresh ? "default" : "outline"}
                size="icon"
              >
                {autoRefresh ? <Power className="h-4 w-4" /> : <PowerOff className="h-4 w-4" />}
              </Button>
            </div>
          </div>

          {/* Status info */}
          <div className="mt-4 flex flex-wrap gap-4 items-center text-sm text-muted-foreground">
            <span>Total logs: {filteredLogs.length}</span>
            {lastUpdated && (
              <span>
                Last updated: {lastUpdated.toLocaleTimeString()}
              </span>
            )}
            <span className="flex items-center gap-2">
              Auto-refresh: {autoRefresh ? "ON (30s)" : "OFF"}
            </span>
          </div>

          {error && (
            <div className="mt-4 p-3 rounded bg-red-900/50 border border-red-700 text-red-200 text-sm">
              {error}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Runs */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Total Runs</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{filteredLogs.length}</div>
          </CardContent>
        </Card>

        {/* Success Rate */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Success Rate</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-500">
              {filteredLogs.length > 0
                ? (
                    (filteredLogs.filter((l) => l.status.toLowerCase() === "success").length / filteredLogs.length) *
                    100
                  ).toFixed(1)
                : 0}
              %
            </div>
          </CardContent>
        </Card>

        {/* Error Rate */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Error Rate</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-500">
              {filteredLogs.length > 0
                ? (
                    (filteredLogs.filter((l) => l.status.toLowerCase() === "error").length / filteredLogs.length) *
                    100
                  ).toFixed(1)
                : 0}
              %
            </div>
          </CardContent>
        </Card>

        {/* Unique Crons */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Active Crons</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{uniqueCronNames.length}</div>
          </CardContent>
        </Card>
      </div>

      {/* Critical Pipeline Status */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-medium">
            Critical Pipeline Status
          </CardTitle>
          <CardDescription>
            INGEST → DEDUP → ENRICH → HEALTH (last {range})
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-4 md:gap-8 items-center">
            {pipelineStages.map((stage, index) => {
              const meta = getHealthLevelMeta(stage.healthStatus);
              const Icon = meta.icon;
              const isLast = index === pipelineStages.length - 1;

              return (
                <div key={stage.id} className="flex items-center gap-3">
                  <div className="flex items-center gap-3">
                    <div
                      className={`h-10 w-10 rounded-full border flex items-center justify-center ${meta.ringClass}`}
                    >
                      <Icon className={`h-5 w-5 ${meta.iconClass}`} />
                    </div>
                    <div className="space-y-0.5">
                      <div className="text-[11px] font-semibold tracking-[0.12em] uppercase text-muted-foreground">
                        {stage.label}
                      </div>
                      <div className="flex items-center gap-2">
                        <div
                          className={`text-[11px] font-semibold px-2 py-[2px] rounded-full ${meta.badgeClass}`}
                        >
                          {stage.healthStatus.level}
                        </div>
                        {stage.lastRun && (
                          <span className="text-[10px] text-muted-foreground">
                            Last: {stage.lastRun.toLocaleTimeString()}
                          </span>
                        )}
                      </div>
                      <div className="text-[10px] text-muted-foreground mt-0.5">
                        {stage.healthStatus.description}
                      </div>
                    </div>
                  </div>

                  {/* Arrow between stages (desktop only) */}
                  {!isLast && (
                    <div className="hidden md:block text-muted-foreground text-xs px-1">
                      →
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: Last Runs Table + Status Pie */}
        <div className="space-y-6">
          {/* Last Runs Per Cron */}
          <Card>
            <CardHeader>
              <CardTitle>Last Run Per Cron</CardTitle>
              <CardDescription>{lastRunsPerCron.length} cron jobs</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-3 max-h-[400px] overflow-y-auto">
                {lastRunsPerCron.length === 0 ? (
                  <p className="text-sm text-muted-foreground">No cron runs found</p>
                ) : (
                  lastRunsPerCron.map(({ name, log }) => (
                    <div key={name} className="border-b border-border pb-3 last:border-0">
                      <div className="font-medium text-sm mb-1">{name}</div>
                      <div className="flex items-center justify-between text-xs">
                        <Badge variant={getStatusBadgeVariant(log.status)}>{log.status}</Badge>
                        <span className="text-muted-foreground">
                          {log.duration_ms !== null ? `${log.duration_ms}ms` : "-"}
                        </span>
                      </div>
                      <div className="text-xs text-muted-foreground mt-1">
                        {new Date(log.created_at).toLocaleString()}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </CardContent>
          </Card>

          {/* Status Distribution Pie Chart */}
          <Card>
            <CardHeader>
              <CardTitle>Status Distribution</CardTitle>
              <CardDescription>Breakdown by status type</CardDescription>
            </CardHeader>
            <CardContent>
              {statusDistribution.length === 0 ? (
                <p className="text-sm text-muted-foreground">No data</p>
              ) : (
                <div className="h-[300px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={statusDistribution.map((item) => ({
                          ...item,
                          name: item.status,
                          value: item.count,
                        }))}
                        dataKey="value"
                        nameKey="name"
                        cx="50%"
                        cy="50%"
                        outerRadius={80}
                        label={(entry: any) => `${entry.name}: ${((entry.value / filteredLogs.length) * 100).toFixed(1)}%`}
                      >
                        {statusDistribution.map((entry) => (
                          <Cell key={entry.status} fill={getStatusColor(entry.status)} />
                        ))}
                      </Pie>
                      <Tooltip
                        formatter={(value: number, name: string) => [value, name]}
                        contentStyle={{
                          backgroundColor: "rgba(15, 23, 42, 0.98)",
                          border: "1px solid rgba(148, 163, 184, 0.6)",
                          borderRadius: "8px",
                          padding: "8px 10px",
                        }}
                        labelStyle={{ color: "white", fontSize: 12 }}
                        itemStyle={{ color: "white", fontSize: 12 }}
                      />
                      <Legend />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Right Column: Charts */}
        <div className="lg:col-span-2 space-y-6">
          {/* Runtime Trend */}
          <Card>
            <CardHeader>
              <CardTitle>Runtime Trend</CardTitle>
              <CardDescription>Duration over time (last 200 runs)</CardDescription>
            </CardHeader>
            <CardContent>
              {runtimeTrendData.length === 0 ? (
                <p className="text-sm text-muted-foreground">No data</p>
              ) : (
                <div className="h-[300px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={runtimeTrendData}>
                      <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                      <XAxis
                        dataKey="timestamp"
                        tick={{ fontSize: 10 }}
                        angle={-45}
                        textAnchor="end"
                        height={80}
                      />
                      <YAxis label={{ value: "Duration (ms)", angle: -90, position: "insideLeft" }} />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: "rgba(15, 23, 42, 0.98)",
                          border: "1px solid rgba(148, 163, 184, 0.6)",
                          borderRadius: "8px",
                          padding: "8px 10px",
                        }}
                        labelStyle={{ color: "white", fontSize: 12 }}
                        itemStyle={{ color: "white", fontSize: 12 }}
                      />
                      <Line
                        type="monotone"
                        dataKey="duration"
                        stroke="hsl(142, 76%, 36%)"
                        strokeWidth={2}
                        dot={false}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Error Frequency Bar Chart */}
          <Card>
            <CardHeader>
              <CardTitle>Error Frequency Per Cron</CardTitle>
              <CardDescription>Stability based on last status + error history</CardDescription>
            </CardHeader>
            <CardContent>
              {failRateData.length === 0 ? (
                <p className="text-sm text-muted-foreground">No data</p>
              ) : (
                <div className="h-[300px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={failRateData}>
                      <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                      <XAxis dataKey="cron_name" tick={{ fontSize: 10 }} angle={-45} textAnchor="end" height={100} />
                      <YAxis label={{ value: "Error Frequency (%)", angle: -90, position: "insideLeft" }} />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: "rgba(15, 23, 42, 0.98)",
                          border: "1px solid rgba(148, 163, 184, 0.6)",
                          borderRadius: "8px",
                          padding: "8px 10px",
                        }}
                        labelStyle={{ color: "white", fontSize: 12 }}
                        itemStyle={{ color: "white", fontSize: 12 }}
                        formatter={(value: number, name: string, props: unknown) => {
                          if (name === "displayValue") {
                            const item = (props as { payload?: FailRateDataPoint })?.payload;
                            if (!item) return [value, name];

                            const stabilityLabels: Record<string, string> = {
                              healthy: "Healthy - No recent errors",
                              recovered: "Recovered - Had errors but currently stable",
                              unstable: "Unstable - Some errors in the last 24h",
                              broken: "Broken - All runs failed",
                              idle: "Idle - No runs",
                            };
                            const stabilityLabel = stabilityLabels[item.stability] || "Unknown";

                            return [
                              `${value.toFixed(1)}% (${item.error}/${item.total} runs)`,
                              stabilityLabel
                            ];
                          }
                          return [value, name];
                        }}
                      />
                      <Bar dataKey="displayValue" shape={(props: unknown) => {
                        const { x, y, width, height, payload } = props as {
                          x: number;
                          y: number;
                          width: number;
                          height: number;
                          payload: FailRateDataPoint;
                        };
                        return (
                          <rect
                            x={x}
                            y={y}
                            width={width}
                            height={height}
                            fill={payload.barColor}
                          />
                        );
                      }} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </main>
  );
}
