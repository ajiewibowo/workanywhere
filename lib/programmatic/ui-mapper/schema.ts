// lib/programmatic/ui-mapper/schema.ts

export interface MarketFacts {
  salaryMin?: number | null;
  salaryMax?: number | null;
  region?: string | null;
  tags?: string[];
  source?: string | null;
  trendLabel?: string | null;
  activeRoles?: number | null;
  velocity?: string | null;
  topCompanies?: string[];
}

export interface RoleContent {
  overview: string;
  responsibilities: string[];
  skills: string[];
  marketFacts?: MarketFacts;
  marketSignals?: string;
  relatedRoles?: string[];
  salary?: {
    min: number | null;
    max: number | null;
    region?: string | null;
  };
}

export const defaultMarketFacts: MarketFacts = {
  salaryMin: null,
  salaryMax: null,
  region: null,
  tags: [],
  source: null,
  trendLabel: null,
  activeRoles: null,
  velocity: null,
  topCompanies: [],
};

export const defaultRoleContent: RoleContent = {
  overview: "",
  responsibilities: [],
  skills: [],
  marketFacts: defaultMarketFacts,
  marketSignals: "",
  relatedRoles: [],
  salary: { min: null, max: null, region: null },
};
