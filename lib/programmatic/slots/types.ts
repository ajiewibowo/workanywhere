// lib/programmatic/slots/types.ts

export interface FAQItem {
  q: string;
  a: string;
}

export interface SalaryJSON {
  low: number | null;
  median: number | null;
  high: number | null;
  currency: string | null;
}

export interface MarketFactsJSON {
  demandYoY: number | null;
  techStacks: string[];
  hiringCompanies: string[];
  salaryRange: { low: number | null; high: number | null };
}

export interface SkillInsightsJSON {
  summary: string;
  topSkills: string[];
}

export interface RoleSlotPayload {
  overview: string;
  keySkills: string[];
  responsibilities: string[];
  marketInsights: string;
  faq: FAQItem[];
  salary: SalaryJSON;
  marketFacts: MarketFactsJSON;
  skillInsights: SkillInsightsJSON;
  marketSignals: string;
  relatedRoles: string[];
}

export interface GenerateSlotsOptions {
  roleSlug?: string; // Optional since it's now a separate parameter
  debug?: boolean;
}
