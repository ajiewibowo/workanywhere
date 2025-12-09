"use client";

import { useState, useMemo, useTransition } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { motion } from "framer-motion";
import { CompanyLogo } from "../components/company-logo";
import { Card } from "../components/ui/card";
import { Badge } from "../components/ui/badge";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { getCompanyWebsite } from "@/lib/companies/domain-utils";
import { cn } from "@/lib/utils";

interface Company {
  id: string;
  name: string;
  slug: string;
  domain: string | null;
  website_url: string | null;
  logo_url: string | null;
  remote_policy: string | null;
  open_positions_count: number | null;
  industry: string | null;
  team_size: string | null;
  // Optional fields from remote_companies_directory view
  remote_level?: string | null;
  recent_job_count_7d?: number | null;
  recent_job_count_30d?: number | null;
  actively_hiring?: boolean;
}

interface CompaniesListProps {
  companies: Company[];
}

function getRemotePolicyVariant(remotePolicy: string | null): "success" | "info" | "warning" {
  if (!remotePolicy) return "info";
  const policy = remotePolicy.toUpperCase();
  if (policy === "FULLY REMOTE") return "success";
  if (policy === "REMOTE-FRIENDLY") return "info";
  if (policy === "HYBRID") return "warning";
  return "info";
}

export function CompaniesList({ companies }: CompaniesListProps) {
  const searchParams = useSearchParams();
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  // Initialize search from URL params (supports both 'search' and 'q')
  const initialSearch = searchParams.get("search") ?? searchParams.get("q") ?? "";
  const [searchQuery, setSearchQuery] = useState(initialSearch);

  // Filter states
  const [hiringFilter, setHiringFilter] = useState<'all' | 'active' | 'fully-remote'>('all');
  const [sizeFilter, setSizeFilter] = useState<'all' | '1-50' | '51-200' | '201-500' | '500+'>('all');
  const [categoryFilter, setCategoryFilter] = useState<'all' | 'tech' | 'saas' | 'fintech' | 'ai'>('all');

  // Update search query locally
  const handleSearchChange = (value: string) => {
    setSearchQuery(value);
  };

  // Submit handler to update URL
  const handleSearchSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    const params = new URLSearchParams(Array.from(searchParams.entries()));

    if (searchQuery.trim().length > 0) {
      params.set("search", searchQuery.trim());
    } else {
      params.delete("search");
    }

    const query = params.toString();

    startTransition(() => {
      router.push(query ? `/companies?${query}` : "/companies");
    });
  };

  // Client-side filtering
  const filteredCompanies = useMemo(() => {
    return companies.filter((company) => {
      // --- Search filter ---
      const q = searchQuery?.trim().toLowerCase();
      const matchesSearch =
        !q ||
        company.name.toLowerCase().includes(q) ||
        (company.slug && company.slug.toLowerCase().includes(q)) ||
        (company.industry && company.industry.toLowerCase().includes(q));

      if (!matchesSearch) return false;

      // --- Hiring / remote filter ---
      if (hiringFilter === 'active' && !company.actively_hiring) {
        return false;
      }

      if (hiringFilter === 'fully-remote') {
        // Check if company is fully remote
        const isFullyRemote =
          company.remote_policy?.toUpperCase() === 'FULLY REMOTE' ||
          company.remote_level?.toLowerCase() === 'fully_remote';

        if (!isFullyRemote) return false;
      }

      // --- Company size filter ---
      if (sizeFilter !== 'all') {
        const sizeLabel = company.team_size;
        if (!sizeLabel) return false;

        // Parse size range like "1-50", "51-200", "201-500", "501-1000", "1000+"
        const sizeStr = String(sizeLabel);
        const [minStr, maxStr] = sizeStr.split('-');
        const min = parseInt(minStr, 10);
        const max = maxStr ? parseInt(maxStr, 10) : undefined;

        const fitsRange = (target: typeof sizeFilter) => {
          if (!min || isNaN(min)) return false;

          if (target === '1-50') {
            return min >= 1 && (max ? max <= 50 : min <= 50);
          }

          if (target === '51-200') {
            return min >= 51 && (max ? max <= 200 : min <= 200);
          }

          if (target === '201-500') {
            return min >= 201 && (max ? max <= 500 : min <= 500);
          }

          if (target === '500+') {
            // Handles "500+", "501-1000", "1000+", etc.
            return min >= 500 || (max ? max >= 500 : false);
          }

          return true;
        };

        if (!fitsRange(sizeFilter)) return false;
      }

      // --- Category filter (industry-based) ---
      if (categoryFilter !== 'all') {
        const industry = (company.industry || '').toLowerCase();

        if (categoryFilter === 'tech' && !industry.includes('tech')) {
          return false;
        }

        if (categoryFilter === 'saas' && !industry.includes('saas')) {
          return false;
        }

        if (categoryFilter === 'fintech' && !industry.includes('fintech')) {
          return false;
        }

        if (categoryFilter === 'ai' && !industry.includes('ai')) {
          return false;
        }
      }

      return true;
    });
  }, [companies, searchQuery, hiringFilter, sizeFilter, categoryFilter]);

  return (
    <>
      {/* Search Bar and Filters */}
      <div className="mb-4 md:mb-8 space-y-2">
        {/* Row 1: Search Input */}
        <form onSubmit={handleSearchSubmit} className="w-full">
          <div className="flex gap-2 max-w-md">
            <Input
              type="text"
              placeholder="Search companies…"
              value={searchQuery}
              onChange={(e) => handleSearchChange(e.target.value)}
              className="flex-1"
            />
            <Button
              type="submit"
              variant="outline"
              className="shrink-0"
            >
              Search
            </Button>
          </div>
        </form>

        {/* Row 2: Compact Filter Bar (all filter groups in one row) - Hidden on mobile */}
        <div className="hidden md:flex md:flex-wrap md:items-center md:gap-2 md:gap-3 md:mt-1">
          {/* Group 1: Hiring / Remote */}
          <div className="flex items-center gap-1">
            <span className="hidden sm:inline text-[11px] text-muted-foreground">Hiring / Remote:</span>

            <Button
              type="button"
              variant="outline"
              size="sm"
              className={cn(
                'h-7 rounded-full px-2 text-[11px]',
                hiringFilter === 'all' && 'bg-primary text-primary-foreground border-primary'
              )}
              onClick={() => setHiringFilter('all')}
            >
              All
            </Button>

            <Button
              type="button"
              variant="outline"
              size="sm"
              className={cn(
                'h-7 rounded-full px-2 text-[11px]',
                hiringFilter === 'active' && 'bg-emerald-500/20 text-emerald-300 border-emerald-500/50'
              )}
              onClick={() => setHiringFilter('active')}
            >
              Actively hiring
            </Button>

            <Button
              type="button"
              variant="outline"
              size="sm"
              className={cn(
                'h-7 rounded-full px-2 text-[11px]',
                hiringFilter === 'fully-remote' && 'bg-sky-500/20 text-sky-200 border-sky-500/50'
              )}
              onClick={() => setHiringFilter('fully-remote')}
            >
              Fully remote
            </Button>
          </div>

          {/* Group 2: Company Size */}
          <div className="flex items-center gap-1">
            <span className="hidden sm:inline text-[11px] text-muted-foreground">Size:</span>

            {(['all', '1-50', '51-200', '201-500', '500+'] as const).map((value) => (
              <Button
                key={value}
                type="button"
                variant="outline"
                size="sm"
                className={cn(
                  'h-7 rounded-full px-2 text-[11px]',
                  sizeFilter === value && 'bg-primary text-primary-foreground border-primary'
                )}
                onClick={() => setSizeFilter(value)}
              >
                {value === 'all' ? 'All' : value}
              </Button>
            ))}
          </div>

          {/* Group 3: Category */}
          <div className="flex items-center gap-1">
            <span className="hidden sm:inline text-[11px] text-muted-foreground">Category:</span>

            {(['all', 'tech', 'saas', 'fintech', 'ai'] as const).map((value) => (
              <Button
                key={value}
                type="button"
                variant="outline"
                size="sm"
                className={cn(
                  'h-7 rounded-full px-2 text-[11px]',
                  categoryFilter === value && 'bg-primary text-primary-foreground border-primary'
                )}
                onClick={() => setCategoryFilter(value)}
              >
                {value === 'all'
                  ? 'All'
                  : value === 'saas'
                  ? 'SaaS'
                  : value === 'ai'
                  ? 'AI'
                  : value === 'fintech'
                  ? 'Fintech'
                  : 'Tech'}
              </Button>
            ))}
          </div>
        </div>
      </div>

      {/* Companies Grid */}
      {filteredCompanies.length === 0 ? (
        <div className="text-center py-12">
          <p className="text-muted-foreground">
            No companies match your filters. Try adjusting the search or filters above.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {filteredCompanies.map((company, index) => {
            // Use open_positions_count from company_insights (already mapped in server component)
            const openPositions = company.open_positions_count ?? 0;
            return (
              <motion.div
                key={company.id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.15, delay: index * 0.01 }}
              >
                <Card className="p-6 rounded-2xl shadow-sm hover:shadow-md transition-all duration-150 hover:scale-[1.02] border-border bg-card/60 h-full">
                  <div className="flex flex-col h-full">
                    {/* Logo and Name */}
                    <div className="flex items-start gap-4 mb-4">
                      <Link
                        href={`/companies/${company.slug}`}
                        className="shrink-0 cursor-pointer"
                      >
                        <CompanyLogo name={company.name} logoUrl={company.logo_url} size="small" />
                      </Link>
                      <div className="flex-1 min-w-0">
                        <Link href={`/companies/${company.slug}`}>
                          <h3 className="text-base md:text-lg font-semibold text-foreground mb-1 truncate hover:underline">
                            {company.name}
                          </h3>
                        </Link>
                        {(() => {
                          const website = getCompanyWebsite(company);
                          return website ? (
                            <p className="text-sm text-muted-foreground truncate">
                              {website.label}
                            </p>
                          ) : null;
                        })()}
                      </div>
                    </div>

                    {/* Badges */}
                    <div className="flex flex-wrap gap-2 mb-3">
                      {/* Actively hiring badge - always first and more prominent */}
                      {company.actively_hiring && (
                        <Badge
                          variant="success"
                          className="font-medium"
                        >
                          Actively hiring
                        </Badge>
                      )}
                      {/* Remote policy badge */}
                      {company.remote_policy && (
                        <Badge variant={getRemotePolicyVariant(company.remote_policy)}>
                          {company.remote_policy}
                        </Badge>
                      )}
                      {/* Industry and team size - only show if not null */}
                      {company.industry && (
                        <Badge
                          variant="outline"
                          className="bg-zinc-200 text-zinc-800 border-zinc-300 dark:bg-zinc-800 dark:text-zinc-100 dark:border-zinc-600"
                        >
                          {company.industry}
                        </Badge>
                      )}
                      {company.team_size && (
                        <Badge
                          variant="outline"
                          className="bg-zinc-200 text-zinc-800 border-zinc-300 dark:bg-zinc-800 dark:text-zinc-100 dark:border-zinc-600"
                        >
                          {company.team_size}
                        </Badge>
                      )}
                    </div>

                    {/* Open Positions */}
                    <div className="mb-4">
                      <p className="text-sm text-muted-foreground">
                        {openPositions === 0
                          ? "No open positions"
                          : `${openPositions.toLocaleString()} open position${openPositions === 1 ? "" : "s"}`}
                      </p>
                      {/* Show recent hiring activity if available */}
                      {openPositions > 0 && company.recent_job_count_7d != null && company.recent_job_count_7d > 0 && (
                        <p className="text-xs text-emerald-800 dark:text-emerald-400 mt-1">
                          +{company.recent_job_count_7d} this week
                        </p>
                      )}
                    </div>

                    {/* View Roles Button */}
                    {openPositions > 0 && (
                      <div className="mt-auto">
                        <Link href={`/companies/${company.slug}`}>
                          <Button
                            variant="outline"
                            className="w-full mt-2 text-xs cursor-pointer"
                          >
                            View {openPositions.toLocaleString()} role{openPositions === 1 ? "" : "s"} →
                          </Button>
                        </Link>
                      </div>
                    )}
                  </div>
                </Card>
              </motion.div>
            );
          })}
        </div>
      )}
    </>
  );
}

