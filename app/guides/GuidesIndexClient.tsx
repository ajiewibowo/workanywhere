"use client";

import { useState, useMemo, useEffect } from "react";
import Link from "next/link";
import { Input } from "@/app/components/ui/input";
import { Button } from "@/app/components/ui/button";
import type { Guide } from "@/lib/guides/getGuide";

// Category display order
export const CATEGORY_ORDER = [
  "Remote Work Fundamentals",
  "Job-Specific Guides",
  "Career Transitions",
  "Country & Visa Guides",
  "Productivity & Tools",
  "Lifestyle & Digital Nomad",
  "General Guides",
  "Legacy Guides",
];

interface GuidesIndexClientProps {
  guides: Guide[];
}

export default function GuidesIndexClient({ guides }: GuidesIndexClientProps) {
  const [search, setSearch] = useState("");
  const [limit, setLimit] = useState(15);

  // Filter guides by search query (title or description)
  const filteredGuides = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return guides;

    return guides.filter((guide) => {
      const title = guide.frontmatter.title?.toLowerCase() ?? "";
      const description = guide.frontmatter.description?.toLowerCase() ?? "";
      return title.includes(query) || description.includes(query);
    });
  }, [guides, search]);

  // Group guides by category
  const guidesByCategory = useMemo(() => {
    const groups: Record<string, Guide[]> = {};

    for (const g of filteredGuides) {
      const cat = g.frontmatter.category ?? "General Guides";
      if (!groups[cat]) groups[cat] = [];
      groups[cat].push(g);
    }

    return groups;
  }, [filteredGuides]);

  // Get ordered categories (only those with guides)
  const orderedCategories = useMemo(
    () => CATEGORY_ORDER.filter((cat) => guidesByCategory[cat]?.length > 0),
    [guidesByCategory]
  );

  // Reset limit when search changes
  useEffect(() => {
    setLimit(15);
  }, [search]);

  // Empty state when no results
  if (filteredGuides.length === 0) {
    return (
      <section className="mt-12 border-t pt-8">
        <div className="mb-4">
          <h2 className="mb-1 text-lg font-semibold">
            All remote work guides
          </h2>
          <p className="text-sm text-muted-foreground">
            Explore every deep-dive guide we've published about remote work, job
            search, and careers.
          </p>
        </div>

        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between mb-6">
          <Input
            placeholder="Search guides (e.g., frontend, visas, Indonesia)…"
            className="md:max-w-sm bg-slate-950/60 border-slate-800"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <p className="text-xs text-slate-400">
            Showing 0 of 0 guides
          </p>
        </div>

        <div className="mt-6 rounded-xl border border-dashed border-slate-700 bg-slate-950/60 p-6 text-center text-sm text-slate-300">
          No guides match your search.
          <br />
          Try different keywords (e.g., "frontend", "visa", "Indonesia").
        </div>
      </section>
    );
  }

  // Global limit tracking across categories
  let globalUsed = 0;
  const hasMoreGuides = filteredGuides.length > limit;

  return (
    <section className="mt-12 border-t pt-8">
      <div className="mb-4">
        <h2 className="mb-1 text-lg font-semibold">
          All remote work guides
        </h2>
        <p className="text-sm text-muted-foreground">
          Explore every deep-dive guide we've published about remote work, job
          search, and careers.
        </p>
      </div>

      {/* Search and count */}
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between mb-6">
        <Input
          placeholder="Search guides (e.g., frontend, visas, Indonesia)…"
          className="md:max-w-sm bg-slate-950/60 border-slate-800"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <p className="text-xs text-slate-400">
          Showing {Math.min(limit, filteredGuides.length)} of {filteredGuides.length} guides
        </p>
      </div>

      {/* Grouped guides by category */}
      {orderedCategories.map((category) => {
        const categoryGuides = guidesByCategory[category];
        if (!categoryGuides || categoryGuides.length === 0) return null;

        // Calculate how many guides from this category to show
        const remainingLimit = limit - globalUsed;
        if (remainingLimit <= 0) return null;

        const visibleCategoryGuides = categoryGuides.slice(0, remainingLimit);
        globalUsed += visibleCategoryGuides.length;

        return (
          <section key={category} className="space-y-4 mt-10 first:mt-0">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold">{category}</h2>
              <span className="text-xs text-slate-400">
                {categoryGuides.length} {categoryGuides.length === 1 ? 'guide' : 'guides'}
              </span>
            </div>

            <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
              {visibleCategoryGuides.map((guide) => {
                const updatedDate = guide.frontmatter.updatedAt
                  ? new Date(guide.frontmatter.updatedAt)
                  : guide.frontmatter.publishedAt
                  ? new Date(guide.frontmatter.publishedAt)
                  : null;

                const formattedDate = updatedDate
                  ? updatedDate.toLocaleDateString("en-US", {
                      month: "short",
                      year: "numeric",
                    })
                  : null;

                return (
                  <Link
                    key={guide.frontmatter.slug}
                    href={`/guides/${guide.frontmatter.slug}`}
                    className="group h-full rounded-lg border bg-card p-4 transition hover:bg-accent/40"
                  >
                    <h3 className="mb-1.5 text-sm font-semibold group-hover:underline line-clamp-2">
                      {guide.frontmatter.title}
                    </h3>
                    <p className="mb-2 text-xs text-muted-foreground line-clamp-2">
                      {guide.frontmatter.description}
                    </p>
                    {formattedDate && (
                      <p className="text-[10px] text-muted-foreground">
                        Updated {formattedDate}
                      </p>
                    )}
                  </Link>
                );
              })}
            </div>
          </section>
        );
      })}

      {/* Load more button */}
      {hasMoreGuides && (
        <div className="flex justify-center mt-8">
          <Button
            variant="outline"
            className="border-slate-700 text-slate-100"
            onClick={() => setLimit((prev) => prev + 12)}
          >
            Load 12 more guides
          </Button>
        </div>
      )}
    </section>
  );
}
