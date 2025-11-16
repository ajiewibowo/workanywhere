"use client";

import { useState } from "react";
import { Card, CardHeader, CardTitle, CardContent } from "@/app/components/ui/card";
import { Button } from "@/app/components/ui/button";

type Props = {
  defaultSummaryText: string;
  defaultLinkedinText: string;
};

export function InsightsExportCard({
  defaultSummaryText,
  defaultLinkedinText,
}: Props) {
  const [range, setRange] = useState<7 | 30 | 90>(30);
  const [mode, setMode] = useState<"summary" | "linkedin">("summary");

  const [summaryText, setSummaryText] = useState(defaultSummaryText);
  const [linkedinText, setLinkedinText] = useState(defaultLinkedinText);

  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);

  const fetchForRange = async (newRange: 7 | 30 | 90) => {
    setRange(newRange);
    setLoading(true);
    try {
      const res = await fetch(
        `/api/admin/job-intel/insight?days=${newRange}`,
        { cache: "no-store" }
      );
      if (!res.ok) throw new Error("Failed to fetch insight");
      const json = await res.json();
      setSummaryText(json.summaryText ?? defaultSummaryText);
      setLinkedinText(json.linkedinText ?? defaultLinkedinText);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = async () => {
    const text =
      mode === "summary" ? summaryText : linkedinText;

    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (e) {
      console.error("Failed to copy insight text", e);
    }
  };

  return (
    <Card>
      <CardHeader className="space-y-4">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <CardTitle>Insight summary</CardTitle>

          <div className="flex flex-wrap items-center gap-3">
            {/* Range selector */}
            <div className="inline-flex rounded-md border bg-background p-1 text-xs">
              {[7, 30, 90].map((value) => {
                const v = value as 7 | 30 | 90;
                const active = range === v;
                return (
                  <button
                    key={v}
                    type="button"
                    onClick={() => fetchForRange(v)}
                    className={[
                      "px-2.5 py-1 rounded-md transition-colors",
                      active
                        ? "bg-primary text-primary-foreground"
                        : "text-muted-foreground hover:bg-muted",
                    ].join(" ")}
                  >
                    Last {v}d
                  </button>
                );
              })}
            </div>

            {/* Mode toggle */}
            <div className="inline-flex rounded-md border bg-background p-1 text-xs">
              {(["summary", "linkedin"] as const).map((m) => {
                const active = mode === m;
                return (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setMode(m)}
                    className={[
                      "px-2.5 py-1 rounded-md capitalize transition-colors",
                      active
                        ? "bg-primary text-primary-foreground"
                        : "text-muted-foreground hover:bg-muted",
                    ].join(" ")}
                  >
                    {m === "summary" ? "Summary" : "LinkedIn post"}
                  </button>
                );
              })}
            </div>

            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={handleCopy}
            >
              {copied ? "Copied!" : "Copy text"}
            </Button>
          </div>
        </div>

        <p className="text-xs text-muted-foreground">
          English-only insight for newsletters, partner updates, or social posts.
          Use <strong>Summary</strong> for email/updates and{" "}
          <strong>LinkedIn post</strong> for social. Range selector controls the
          lookback window (7/30/90 days).
        </p>
      </CardHeader>
      <CardContent>
        {loading && (
          <p className="mb-2 text-xs text-muted-foreground">
            Updating insight…
          </p>
        )}
        <textarea
          readOnly
          className="mt-1 w-full min-h-[150px] resize-y rounded-md border bg-background p-3 text-sm font-normal leading-relaxed"
          value={mode === "summary" ? summaryText : linkedinText}
        />
      </CardContent>
    </Card>
  );
}

