/**
 * Production Programmatic Engine Types
 * Minimal types for role-based remote job pages
 */

export type ProgrammaticRoleSlug =
  | "data-entry"
  | "virtual-assistant"
  | "customer-support"
  | "software-engineer"
  | "product-manager"
  | "sales-representative"
  | "marketing-specialist"
  | "social-media-manager"
  | "copywriter"
  | "customer-success-manager"
  | "react-developer"
  | "frontend-developer"
  | "react-native-developer"
  | "backend-developer"
  | "fullstack-developer"
  | "nodejs-developer"
  | "python-developer"
  | "golang-developer"
  | "mobile-developer"
  | "android-developer"
  | "ios-developer"
  | "devops-engineer"
  | "cloud-engineer"
  | "site-reliability-engineer"
  | "infrastructure-engineer"
  | "data-analyst"
  | "data-engineer";

export interface ProgrammaticRoleConfig {
  slug: ProgrammaticRoleSlug;
  label: string; // e.g. "Software Engineer"
  h1: string; // Page H1 heading
  seoTitle: string; // e.g. "Software Engineer Remote Jobs - WorkAnywhere.pro"
  seoDescription: string;
  path: string; // e.g. "/remote-jobs/software-engineer"
  canonicalUrl: string; // Full URL, e.g. "https://www.workanywhere.pro/remote-jobs/software-engineer"
}

export interface ProgrammaticJobItem {
  id: string;
  title: string;
  company: string;
  location: string;
  salary?: string;
  url: string;
  isRemote: boolean;
}

