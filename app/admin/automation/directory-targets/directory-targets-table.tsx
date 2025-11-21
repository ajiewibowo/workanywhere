"use client";

import { useState } from "react";
import { Badge } from "@/app/components/ui/badge";
import { formatDistanceToNow } from "date-fns";
import type { AutomationDirectoryTarget } from "../types";

interface DirectoryTargetsTableProps {
  targets: AutomationDirectoryTarget[];
}

function formatRelativeTime(dateString: string | null): {
  relative: string;
  absolute: string;
} {
  if (!dateString) {
    return { relative: "—", absolute: "" };
  }

  try {
    const date = new Date(dateString);
    if (Number.isNaN(date.getTime())) {
      return { relative: "—", absolute: "" };
    }

    const relative = formatDistanceToNow(date, { addSuffix: true });
    const absolute = date.toLocaleString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });

    return { relative, absolute };
  } catch {
    return { relative: "—", absolute: "" };
  }
}

function getModeBadgeVariant(mode: string): "success" | "warning" {
  return mode === "auto" ? "success" : "warning";
}

function getSubmitStatusBadgeVariant(
  status: string | null
): "success" | "secondary" | "warning" | "default" {
  if (!status) return "secondary";
  const normalized = status.toLowerCase();
  if (normalized === "success") return "success";
  if (normalized === "error") return "default";
  if (normalized === "manual-only" || normalized === "skipped") return "warning";
  return "secondary";
}

function getListingStatusBadgeVariant(
  status: string | null
): "success" | "secondary" | "warning" | "default" {
  if (!status) return "secondary";
  const normalized = status.toLowerCase();
  if (normalized === "listed") return "success";
  if (normalized === "not-found") return "default";
  if (normalized === "error") return "warning";
  if (normalized === "skipped") return "secondary";
  return "secondary";
}

function truncateUrl(url: string, maxLength: number = 40): string {
  if (url.length <= maxLength) return url;
  return url.substring(0, maxLength - 3) + "...";
}

function copyToClipboard(text: string) {
  navigator.clipboard.writeText(text);
}

export function DirectoryTargetsTable({ targets }: DirectoryTargetsTableProps) {
  const [copiedUrl, setCopiedUrl] = useState<string | null>(null);

  const handleCopy = (url: string) => {
    copyToClipboard(url);
    setCopiedUrl(url);
    setTimeout(() => setCopiedUrl(null), 2000);
  };

  return (
    <div className="rounded-lg border border-border bg-card overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead className="bg-muted/50 border-b border-border">
            <tr>
              <th className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                Name
              </th>
              <th className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                Slug
              </th>
              <th className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                Mode
              </th>
              <th className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                Active
              </th>
              <th className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                Submit URL
              </th>
              <th className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                Listing URL
              </th>
              <th className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                Last Submit
              </th>
              <th className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                Last Listing Check
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {targets.map((target) => {
              const submitTime = formatRelativeTime(target.last_submitted_at);
              const listingCheckTime = formatRelativeTime(
                target.last_listing_check_at
              );

              return (
                <tr
                  key={target.id}
                  className="hover:bg-muted/30 transition-colors"
                >
                  {/* Name */}
                  <td className="px-4 py-3 text-sm font-medium text-foreground">
                    {target.name}
                  </td>

                  {/* Slug */}
                  <td className="px-4 py-3 text-sm text-muted-foreground font-mono">
                    {target.slug}
                  </td>

                  {/* Mode */}
                  <td className="px-4 py-3 text-sm">
                    <Badge variant={getModeBadgeVariant(target.mode)}>
                      {target.mode}
                    </Badge>
                  </td>

                  {/* Active */}
                  <td className="px-4 py-3 text-sm">
                    {target.active ? (
                      <span className="text-lg">🟢</span>
                    ) : (
                      <span className="text-lg">⚪</span>
                    )}
                  </td>

                  {/* Submit URL */}
                  <td className="px-4 py-3 text-sm">
                    <div className="flex items-center gap-2">
                      <a
                        href={target.submit_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-emerald-500 hover:underline"
                        title={target.submit_url}
                      >
                        {truncateUrl(target.submit_url)}
                      </a>
                      <button
                        onClick={() => handleCopy(target.submit_url)}
                        className="text-muted-foreground hover:text-foreground transition-colors"
                        title="Copy URL"
                      >
                        {copiedUrl === target.submit_url ? (
                          <svg
                            className="w-4 h-4"
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth={2}
                              d="M5 13l4 4L19 7"
                            />
                          </svg>
                        ) : (
                          <svg
                            className="w-4 h-4"
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth={2}
                              d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z"
                            />
                          </svg>
                        )}
                      </button>
                      <a
                        href={target.submit_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-muted-foreground hover:text-foreground transition-colors"
                        title="Open in new tab"
                      >
                        <svg
                          className="w-4 h-4"
                          fill="none"
                          stroke="currentColor"
                          viewBox="0 0 24 24"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14"
                          />
                        </svg>
                      </a>
                    </div>
                  </td>

                  {/* Listing URL */}
                  <td className="px-4 py-3 text-sm">
                    {target.listing_url ? (
                      <div className="flex items-center gap-2">
                        <a
                          href={target.listing_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-emerald-500 hover:underline"
                          title={target.listing_url}
                        >
                          {truncateUrl(target.listing_url)}
                        </a>
                        <button
                          onClick={() => handleCopy(target.listing_url!)}
                          className="text-muted-foreground hover:text-foreground transition-colors"
                          title="Copy URL"
                        >
                          {copiedUrl === target.listing_url ? (
                            <svg
                              className="w-4 h-4"
                              fill="none"
                              stroke="currentColor"
                              viewBox="0 0 24 24"
                            >
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={2}
                                d="M5 13l4 4L19 7"
                              />
                            </svg>
                          ) : (
                            <svg
                              className="w-4 h-4"
                              fill="none"
                              stroke="currentColor"
                              viewBox="0 0 24 24"
                            >
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={2}
                                d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z"
                              />
                            </svg>
                          )}
                        </button>
                        <a
                          href={target.listing_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-muted-foreground hover:text-foreground transition-colors"
                          title="Open in new tab"
                        >
                          <svg
                            className="w-4 h-4"
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth={2}
                              d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14"
                            />
                          </svg>
                        </a>
                      </div>
                    ) : (
                      <span className="text-muted-foreground">—</span>
                    )}
                  </td>

                  {/* Last Submit */}
                  <td className="px-4 py-3 text-sm">
                    <div className="flex flex-col gap-1">
                      {target.last_submitted_at ? (
                        <>
                          <div className="flex items-center gap-2">
                            <span className="text-foreground">
                              {submitTime.relative}
                            </span>
                            {target.last_submit_status && (
                              <Badge
                                variant={getSubmitStatusBadgeVariant(
                                  target.last_submit_status
                                )}
                              >
                                {target.last_submit_status}
                              </Badge>
                            )}
                          </div>
                          {submitTime.absolute && (
                            <span className="text-xs text-muted-foreground">
                              {submitTime.absolute}
                            </span>
                          )}
                        </>
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </div>
                  </td>

                  {/* Last Listing Check */}
                  <td className="px-4 py-3 text-sm">
                    <div className="flex flex-col gap-1">
                      {target.last_listing_check_at ? (
                        <>
                          <div className="flex items-center gap-2">
                            <span className="text-foreground">
                              {listingCheckTime.relative}
                            </span>
                            {target.last_listing_status && (
                              <Badge
                                variant={getListingStatusBadgeVariant(
                                  target.last_listing_status
                                )}
                              >
                                {target.last_listing_status}
                              </Badge>
                            )}
                          </div>
                          {listingCheckTime.absolute && (
                            <span className="text-xs text-muted-foreground">
                              {listingCheckTime.absolute}
                            </span>
                          )}
                        </>
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
