"use client";

import { useEffect, useState, useTransition } from "react";
import { JobsTimeSeriesChart } from "./jobs-time-series-chart";
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "@/app/components/ui/select";
import { Button } from "@/app/components/ui/button";

type Point = { day: string; count: number };

const RANGE_OPTIONS = [7, 30, 90] as const;

const ROLE_OPTIONS = [
  "All roles",
  "Engineering",
  "Product & Design",
  "Marketing",
  "Data & AI",
  "Operations & Finance",
  "Sales & Customer Success",
] as const;

type Range = (typeof RANGE_OPTIONS)[number];

export function JobsTimeSeriesSection({
  initialData,
}: {
  initialData: Point[];
}) {
  const [range, setRange] = useState<Range>(30);
  const [role, setRole] = useState<string>("All roles");
  const [data, setData] = useState<Point[]>(initialData);
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    // default state = sudah di-hydrate dari server (30d, All roles)
    if (range === 30 && role === "All roles") {
      setData(initialData);
      return;
    }

    startTransition(async () => {
      const params = new URLSearchParams({
        days: String(range),
        role: role === "All roles" ? "all" : role,
      });

      const res = await fetch(`/api/admin/job-intel/timeseries?${params}`, {
        cache: "no-store",
      });

      if (!res.ok) return;
      const json = await res.json();
      setData(json.data ?? []);
    });
  }, [range, role, initialData]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          {/* Range buttons */}
          <div className="inline-flex rounded-md border bg-background p-1">
            {RANGE_OPTIONS.map((value) => {
              const active = range === value;
              return (
                <Button
                  key={value}
                  type="button"
                  variant={active ? "default" : "ghost"}
                  size="sm"
                  onClick={() => setRange(value)}
                  className="px-3 text-sm"
                >
                  Last {value}d
                </Button>
              );
            })}
          </div>
        </div>

        <div className="flex items-center gap-3">
          {/* Role select */}
          <Select value={role} onValueChange={setRole}>
            <SelectTrigger className="h-9 w-[220px] text-sm border-muted bg-background hover:bg-muted/60 data-[state=open]:bg-muted/80">
              <SelectValue placeholder="All roles" />
            </SelectTrigger>
            <SelectContent className="bg-popover border border-muted">
              {ROLE_OPTIONS.map((opt) => (
                <SelectItem
                  key={opt}
                  value={opt}
                  className="cursor-pointer text-sm data-[highlighted]:bg-primary data-[highlighted]:text-primary-foreground"
                >
                  {opt}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <a
            href={`/api/admin/job-intel/export?kind=timeseries&days=${range}&role=${
              role === "All roles" ? "all" : encodeURIComponent(role)
            }`}
            className="text-xs text-muted-foreground hover:underline"
          >
            Download CSV
          </a>
        </div>
      </div>

      {isPending && (
        <p className="text-xs text-muted-foreground">Updating chart…</p>
      )}

      <JobsTimeSeriesChart data={data} />
    </div>
  );
}

