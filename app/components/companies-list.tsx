"use client";

import { useState, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { motion } from "framer-motion";
import { CompanyLogo } from "../components/company-logo";
import { Card } from "../components/ui/card";
import { Badge } from "../components/ui/badge";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { getCompanyWebsite } from "@/lib/companies/domain-utils";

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
  activeOnly?: boolean;
}

function getRemotePolicyVariant(remotePolicy: string | null): "success" | "info" | "warning" {
  if (!remotePolicy) return "info";
  const policy = remotePolicy.toUpperCase();
  if (policy === "FULLY REMOTE") return "success";
  if (policy === "REMOTE-FRIENDLY") return "info";
  if (policy === "HYBRID") return "warning";
  return "info";
}

export function CompaniesList({ companies, activeOnly = false }: CompaniesListProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [searchQuery, setSearchQuery] = useState(searchParams.get('q') || "");

  // Update URL when search query changes (with debounce-like behavior on form submit)
  const handleSearchChange = (value: string) => {
    setSearchQuery(value);
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (searchQuery.trim()) {
      params.set('q', searchQuery.trim());
    }
    if (activeOnly) {
      params.set('active', '1');
    }
    // Reset to page 1 when searching (no page param needed, /companies is page 1)
    const queryString = params.toString();
    router.push(queryString ? `/companies?${queryString}` : '/companies');
  };

  const handleActiveToggle = (checked: boolean) => {
    const params = new URLSearchParams();
    if (searchQuery.trim()) {
      params.set('q', searchQuery.trim());
    }
    if (checked) {
      params.set('active', '1');
    }
    const queryString = params.toString();
    router.push(queryString ? `/companies?${queryString}` : '/companies');
  };

  return (
    <>
      {/* Search Bar and Filter */}
      <div className="mb-8">
        <form onSubmit={handleSearchSubmit}>
          <Input
            type="text"
            placeholder="Search companies…"
            value={searchQuery}
            onChange={(e) => handleSearchChange(e.target.value)}
            className="max-w-md"
          />
        </form>

        {/* Actively Hiring Toggle */}
        <div className="flex items-center gap-2 mt-4">
          <input
            type="checkbox"
            id="activeOnly"
            checked={activeOnly}
            onChange={(e) => handleActiveToggle(e.target.checked)}
            className="h-4 w-4 rounded border-border text-primary focus:ring-primary"
          />
          <label
            htmlFor="activeOnly"
            className="text-sm text-foreground cursor-pointer select-none"
          >
            Actively hiring only
          </label>
        </div>
      </div>

      {/* Companies Grid */}
      {companies.length === 0 ? (
        <div className="text-center py-12">
          <p className="text-muted-foreground">
            {searchQuery ? "No companies found matching your search." : "No companies found."}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {companies.map((company, index) => {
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
                          <h2 className="text-lg font-semibold text-foreground mb-1 truncate hover:underline">
                            {company.name}
                          </h2>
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
                      {company.actively_hiring && (
                        <Badge variant="success" className="bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/20">
                          Actively hiring
                        </Badge>
                      )}
                      {company.remote_policy && (
                        <Badge variant={getRemotePolicyVariant(company.remote_policy)}>
                          {company.remote_policy}
                        </Badge>
                      )}
                      {company.industry && (
                        <Badge variant="outline">{company.industry}</Badge>
                      )}
                      {company.team_size && (
                        <Badge variant="outline">{company.team_size}</Badge>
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
                        <p className="text-xs text-emerald-600 dark:text-emerald-400 mt-1">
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
                            View roles →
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

