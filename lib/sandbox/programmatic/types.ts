/**
 * Types untuk Programmatic Engine
 */

export interface ProgrammaticSection {
  id: string;      // e.g. "responsibilities"
  title: string;   // e.g. "Key Responsibilities"
  items: string[]; // bullet points
}

export interface ProgrammaticRoleStats {
  estimatedJobCount?: number;      // e.g. 120
  estimatedJobRange?: string;      // e.g. "120–180"
  exampleCompanies?: string[];     // e.g. ["Deel", "Remote", "SupportYourApp"]
  typicalSalaryRange?: string;     // e.g. "$15–25/hour (global rough estimate)"
}

export interface ProgrammaticPageConfig {
  role: string;
  title: string;
  description: string;
  h1: string;
  intro: string;
  keywords?: string[];
  sections?: ProgrammaticSection[];
  slug?: string;          // e.g. "data-entry"
  path?: string;          // e.g. "/remote-jobs/data-entry"
  canonicalUrl?: string;  // e.g. "https://www.workanywhere.pro/remote-jobs/data-entry"
  structuredData?: Record<string, any>;
  stats?: ProgrammaticRoleStats;
}

export interface RoleBaseConfig {
  role: string;
  category?: string;
  seniorityHint?: string;
  keywords?: string[]; // Custom keywords for SEO (optional, falls back to auto-generated if not provided)
}

