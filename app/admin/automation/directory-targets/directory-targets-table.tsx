"use client";

import { useState, useMemo } from "react";
import { Badge } from "@/app/components/ui/badge";
import { formatDistanceToNow } from "date-fns";
import { ExternalLink, ArrowUpDown, ArrowUp, ArrowDown } from "lucide-react";
import Link from "next/link";
import type { AutomationDirectoryTarget } from "../types";
import { ListingCheckUrlEditor } from "./listing-check-url-editor";
import { ListingCheckStrategyEditor } from "./listing-check-strategy-editor";
import { ModeEditor } from "./mode-editor";

interface DirectoryTargetsTableProps {
  targets: AutomationDirectoryTarget[];
}

type SortField = "name" | "mode" | "active" | "submit_url" | "listing_url" | "last_submitted_at" | "listing_status";
type SortDirection = "asc" | "desc" | null;

function renderListingStatusBadge(status: string | null) {
  const normalized = status?.toLowerCase();

  switch (normalized) {
    case "listed":
      return (
        <span className="inline-flex items-center px-2.5 py-0.5 rounded-md text-xs font-medium bg-emerald-500/15 text-emerald-300 border border-emerald-500/20">
          listed
        </span>
      );
    case "not_found":
      return (
        <span className="inline-flex items-center px-2.5 py-0.5 rounded-md text-xs font-medium bg-amber-500/15 text-amber-300 border border-amber-500/20">
          not found
        </span>
      );
    case "error":
      return (
        <span className="inline-flex items-center px-2.5 py-0.5 rounded-md text-xs font-medium bg-rose-500/15 text-rose-300 border border-rose-500/20">
          error
        </span>
      );
    default:
      return (
        <span className="inline-flex items-center px-2.5 py-0.5 rounded-md text-xs font-medium bg-slate-500/20 text-slate-300/80 border border-slate-500/30">
          unknown
        </span>
      );
  }
}

function SortableHeader({
  label,
  field,
  currentSort,
  currentDirection,
  onSort,
}: {
  label: string;
  field: SortField;
  currentSort: SortField | null;
  currentDirection: SortDirection;
  onSort: (field: SortField) => void;
}) {
  const isActive = currentSort === field;

  return (
    <button
      type="button"
      className="flex items-center gap-1 text-xs font-semibold text-muted-foreground uppercase tracking-wider hover:text-foreground transition-colors"
      onClick={() => onSort(field)}
    >
      {label}
      {isActive && currentDirection === "asc" && (
        <ArrowUp className="h-3 w-3" />
      )}
      {isActive && currentDirection === "desc" && (
        <ArrowDown className="h-3 w-3" />
      )}
      {!isActive && <ArrowUpDown className="h-3 w-3 opacity-50" />}
    </button>
  );
}

export function DirectoryTargetsTable({ targets }: DirectoryTargetsTableProps) {
  const [sortField, setSortField] = useState<SortField | null>(null);
  const [sortDirection, setSortDirection] = useState<SortDirection>(null);

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      // Cycle through: asc -> desc -> null
      if (sortDirection === "asc") {
        setSortDirection("desc");
      } else if (sortDirection === "desc") {
        setSortDirection(null);
        setSortField(null);
      } else {
        setSortDirection("asc");
      }
    } else {
      setSortField(field);
      setSortDirection("asc");
    }
  };

  const sortedTargets = useMemo(() => {
    if (!sortField || !sortDirection) {
      return targets;
    }

    return [...targets].sort((a, b) => {
      let aVal: any;
      let bVal: any;

      switch (sortField) {
        case "name":
          aVal = a.name.toLowerCase();
          bVal = b.name.toLowerCase();
          break;
        case "mode":
          aVal = a.mode;
          bVal = b.mode;
          break;
        case "active":
          aVal = a.active ? 1 : 0;
          bVal = b.active ? 1 : 0;
          break;
        case "submit_url":
          aVal = a.submit_url?.toLowerCase() || "";
          bVal = b.submit_url?.toLowerCase() || "";
          break;
        case "listing_url":
          aVal = a.listing_url?.toLowerCase() || "";
          bVal = b.listing_url?.toLowerCase() || "";
          break;
        case "last_submitted_at":
          aVal = a.last_submitted_at ? new Date(a.last_submitted_at).getTime() : 0;
          bVal = b.last_submitted_at ? new Date(b.last_submitted_at).getTime() : 0;
          break;
        case "listing_status":
          // Priority: listed > not_found > error > unknown/null
          const statusPriority = { listed: 3, not_found: 2, error: 1, unknown: 0 };
          aVal = statusPriority[a.listing_status as keyof typeof statusPriority] ?? 0;
          bVal = statusPriority[b.listing_status as keyof typeof statusPriority] ?? 0;
          break;
        default:
          return 0;
      }

      if (aVal < bVal) return sortDirection === "asc" ? -1 : 1;
      if (aVal > bVal) return sortDirection === "asc" ? 1 : -1;
      return 0;
    });
  }, [targets, sortField, sortDirection]);

  return (
    <div className="rounded-lg border border-border bg-card overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead className="bg-muted/50 border-b border-border">
            <tr>
              <th className="px-4 py-3 text-left">
                <SortableHeader
                  label="Name"
                  field="name"
                  currentSort={sortField}
                  currentDirection={sortDirection}
                  onSort={handleSort}
                />
              </th>
              <th className="px-4 py-3 text-left">
                <SortableHeader
                  label="Mode"
                  field="mode"
                  currentSort={sortField}
                  currentDirection={sortDirection}
                  onSort={handleSort}
                />
              </th>
              <th className="px-4 py-3 text-left">
                <SortableHeader
                  label="Active"
                  field="active"
                  currentSort={sortField}
                  currentDirection={sortDirection}
                  onSort={handleSort}
                />
              </th>
              <th className="px-4 py-3 text-left">
                <SortableHeader
                  label="Submit URL"
                  field="submit_url"
                  currentSort={sortField}
                  currentDirection={sortDirection}
                  onSort={handleSort}
                />
              </th>
              <th className="px-4 py-3 text-left">
                <SortableHeader
                  label="Listing URL"
                  field="listing_url"
                  currentSort={sortField}
                  currentDirection={sortDirection}
                  onSort={handleSort}
                />
              </th>
              <th className="px-4 py-3 text-left">
                <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                  Check URL
                </span>
              </th>
              <th className="px-4 py-3 text-left">
                <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                  Check Mode
                </span>
              </th>
              <th className="px-4 py-3 text-left">
                <SortableHeader
                  label="Last Submit"
                  field="last_submitted_at"
                  currentSort={sortField}
                  currentDirection={sortDirection}
                  onSort={handleSort}
                />
              </th>
              <th className="px-4 py-3 text-left">
                <SortableHeader
                  label="Listing"
                  field="listing_status"
                  currentSort={sortField}
                  currentDirection={sortDirection}
                  onSort={handleSort}
                />
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {sortedTargets.map((target) => {
              return (
                <tr
                  key={target.id}
                  className="hover:bg-muted/30 transition-colors"
                >
                  {/* Name + Slug */}
                  <td className="px-4 py-3 text-sm">
                    <div className="flex flex-col">
                      <span className="font-medium text-slate-50 text-sm">
                        {target.name}
                      </span>
                      <span className="text-[11px] text-slate-400">
                        {target.slug}
                      </span>
                    </div>
                  </td>

                  {/* Mode */}
                  <td className="px-4 py-3 text-sm">
                    <ModeEditor
                      id={target.id}
                      mode={target.mode ?? "auto"}
                    />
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
                    <div className="flex items-center gap-1 max-w-[260px]">
                      <span className="truncate text-xs text-slate-200">
                        {target.submit_url}
                      </span>
                      <Link
                        href={target.submit_url}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center text-slate-400 hover:text-slate-100 flex-shrink-0"
                        title={target.submit_url}
                      >
                        <ExternalLink className="h-3 w-3" />
                      </Link>
                    </div>
                  </td>

                  {/* Listing URL */}
                  <td className="px-4 py-3 text-sm">
                    {target.listing_url ? (
                      <div className="flex items-center gap-1 max-w-[260px]">
                        <span className="truncate text-xs text-slate-200">
                          {target.listing_url}
                        </span>
                        <Link
                          href={target.listing_url}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center text-slate-400 hover:text-slate-100 flex-shrink-0"
                          title={target.listing_url}
                        >
                          <ExternalLink className="h-3 w-3" />
                        </Link>
                      </div>
                    ) : (
                      <span className="text-xs text-slate-500">—</span>
                    )}
                  </td>

                  {/* Check URL */}
                  <td className="px-4 py-3 text-sm">
                    <ListingCheckUrlEditor
                      id={target.id}
                      listing_check_url={target.listing_check_url}
                    />
                  </td>

                  {/* Check Mode */}
                  <td className="px-4 py-3 text-sm">
                    <ListingCheckStrategyEditor
                      id={target.id}
                      listing_check_strategy={target.listing_check_strategy}
                      listing_check_selector={target.listing_check_selector}
                    />
                  </td>

                  {/* Last Submit */}
                  <td className="px-4 py-3 text-sm">
                    {target.last_submitted_at ? (
                      <div className="flex flex-col gap-0.5 text-xs">
                        <span className="text-slate-100">
                          {formatDistanceToNow(new Date(target.last_submitted_at), {
                            addSuffix: true,
                          })}
                        </span>
                        {target.last_submit_status && (
                          <span className="text-[11px] uppercase tracking-wide text-emerald-300">
                            {target.last_submit_status}
                          </span>
                        )}
                      </div>
                    ) : (
                      <span className="text-xs text-slate-500">—</span>
                    )}
                  </td>

                  {/* Listing (Status + Last Check) */}
                  <td className="px-4 py-3 text-sm">
                    <div className="flex flex-col gap-1">
                      {renderListingStatusBadge(target.listing_status)}
                      <span className="text-[11px] text-slate-400">
                        {target.last_listing_check_at
                          ? formatDistanceToNow(
                              new Date(target.last_listing_check_at),
                              { addSuffix: true }
                            )
                          : "never checked"}
                      </span>
                      {target.listing_error_count !== null &&
                        target.listing_error_count > 0 && (
                          <span className="text-[11px] text-rose-400">
                            {target.listing_error_count} error
                            {target.listing_error_count > 1 ? "s" : ""}
                          </span>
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
