// lib/programmatic/data/canonical-role-job-aliases.ts
/**
 * Canonical Role Job Query Aliases
 * 
 * Maps canonical role slugs to arrays of job title aliases for improved job matching.
 * Used by loadProgrammaticJobsForRole to expand search queries.
 * 
 * Deterministic, no AI. Based on common job title variations.
 */

import type { ProgrammaticRoleSlug } from "../types";
import { CANONICAL_ROLE_SLUG_SET } from "./roles.config";

/**
 * Job title aliases for canonical roles
 * Used to improve job matching when keywordClusters don't have entries
 */
export const CANONICAL_ROLE_JOB_ALIASES: Partial<Record<ProgrammaticRoleSlug, string[]>> = {
  "frontend-engineer": [
    "Frontend Engineer",
    "Front End Engineer",
    "Frontend Developer",
    "Front-End Developer",
    "React Developer",
    "Frontend Software Engineer",
    "UI Engineer",
    "Frontend Web Developer",
  ],
  "backend-engineer": [
    "Backend Engineer",
    "Back End Engineer",
    "Backend Developer",
    "Back-End Developer",
    "Node.js Developer",
    "API Engineer",
    "Backend Software Engineer",
    "Server Engineer",
  ],
  "full-stack-engineer": [
    "Full Stack Engineer",
    "Full-Stack Engineer",
    "Full Stack Developer",
    "Full-Stack Developer",
    "Fullstack Engineer",
    "Fullstack Developer",
  ],
  "software-engineer": [
    "Software Engineer",
    "Software Developer",
    "Engineer",
    "Developer",
  ],
  "devops-engineer": [
    "DevOps Engineer",
    "DevOps",
    "Site Reliability Engineer",
    "SRE",
    "Platform Engineer",
  ],
  "cloud-engineer": [
    "Cloud Engineer",
    "Cloud Architect",
    "AWS Engineer",
    "GCP Engineer",
    "Azure Engineer",
  ],
  "site-reliability-engineer": [
    "Site Reliability Engineer",
    "SRE",
    "Reliability Engineer",
    "DevOps Engineer",
  ],
  "data-engineer": [
    "Data Engineer",
    "Data Platform Engineer",
    "ETL Engineer",
    "Data Infrastructure Engineer",
  ],
  "machine-learning-engineer": [
    "Machine Learning Engineer",
    "ML Engineer",
    "MLOps Engineer",
    "AI Engineer",
  ],
  "ai-engineer": [
    "AI Engineer",
    "Artificial Intelligence Engineer",
    "LLM Engineer",
    "GenAI Engineer",
  ],
  "qa-engineer": [
    "QA Engineer",
    "Quality Assurance Engineer",
    "Test Engineer",
    "QA",
  ],
  "test-automation-engineer": [
    "Test Automation Engineer",
    "QA Automation Engineer",
    "Automation Engineer",
    "SDET",
  ],
  "security-engineer": [
    "Security Engineer",
    "Application Security Engineer",
    "Infosec Engineer",
    "Cybersecurity Engineer",
  ],
  "data-analyst": [
    "Data Analyst",
    "Business Analyst",
    "Analytics Analyst",
  ],
  "business-analyst": [
    "Business Analyst",
    "Data Analyst",
    "Product Analyst",
  ],
  "data-scientist": [
    "Data Scientist",
    "ML Scientist",
    "Research Scientist",
  ],
  "analytics-engineer": [
    "Analytics Engineer",
    "Data Engineer",
    "BI Engineer",
  ],
  "business-intelligence-analyst": [
    "Business Intelligence Analyst",
    "BI Analyst",
    "BI Developer",
  ],
  "product-manager": [
    "Product Manager",
    "PM",
    "Product Owner",
    "Technical Product Manager",
  ],
  "technical-product-manager": [
    "Technical Product Manager",
    "TPM",
    "Product Manager",
    "Technical PM",
  ],
  "project-manager": [
    "Project Manager",
    "Program Manager",
    "PM",
  ],
  "program-manager": [
    "Program Manager",
    "Project Manager",
    "Program Lead",
  ],
  "ui-ux-designer": [
    "UI/UX Designer",
    "UX Designer",
    "UI Designer",
    "Product Designer",
  ],
  "product-designer": [
    "Product Designer",
    "UI/UX Designer",
    "UX Designer",
  ],
  "ux-researcher": [
    "UX Researcher",
    "User Researcher",
    "UX Research",
  ],
  "digital-marketer": [
    "Digital Marketer",
    "Digital Marketing Manager",
    "Marketing Manager",
  ],
  "growth-marketer": [
    "Growth Marketer",
    "Growth Marketing Manager",
    "Growth Hacker",
  ],
  "performance-marketer": [
    "Performance Marketer",
    "Performance Marketing Manager",
    "Paid Media Manager",
  ],
  "seo-specialist": [
    "SEO Specialist",
    "SEO Manager",
    "SEO",
    "Search Engine Optimization",
  ],
  "content-marketer": [
    "Content Marketer",
    "Content Marketing Manager",
    "Content Manager",
  ],
  "social-media-manager": [
    "Social Media Manager",
    "Social Media Marketing Manager",
    "Community Manager",
  ],
  "email-marketer": [
    "Email Marketer",
    "Email Marketing Manager",
    "Email Marketing Specialist",
  ],
  "operations-manager": [
    "Operations Manager",
    "Ops Manager",
    "Business Operations Manager",
  ],
  "customer-success-manager": [
    "Customer Success Manager",
    "CSM",
    "Customer Success",
  ],
  "account-manager": [
    "Account Manager",
    "Account Executive",
    "Key Account Manager",
  ],
  "sales-manager": [
    "Sales Manager",
    "Sales Director",
    "Sales Lead",
  ],
  "business-development-manager": [
    "Business Development Manager",
    "BD Manager",
    "Business Development",
  ],
  "revenue-operations-manager": [
    "Revenue Operations Manager",
    "RevOps Manager",
    "Sales Operations Manager",
  ],
  "partnerships-manager": [
    "Partnerships Manager",
    "Partnership Manager",
    "Partner Manager",
  ],
  "sales-operations-manager": [
    "Sales Operations Manager",
    "Sales Ops Manager",
    "RevOps Manager",
  ],
  "customer-support-specialist": [
    "Customer Support Specialist",
    "Customer Support",
    "Support Specialist",
    "Help Desk",
  ],
  "technical-support-engineer": [
    "Technical Support Engineer",
    "Technical Support",
    "Support Engineer",
  ],
  "virtual-assistant": [
    "Virtual Assistant",
    "Executive Assistant",
    "Administrative Assistant",
  ],
  "executive-assistant": [
    "Executive Assistant",
    "EA",
    "Administrative Assistant",
  ],
  "financial-analyst": [
    "Financial Analyst",
    "Finance Analyst",
    "FP&A Analyst",
  ],
  "accountant": [
    "Accountant",
    "Senior Accountant",
    "Staff Accountant",
  ],
  "technical-recruiter": [
    "Technical Recruiter",
    "Tech Recruiter",
    "Technical Talent Acquisition",
  ],
};

/**
 * Get job title aliases for a canonical role slug
 * Returns aliases if available, otherwise returns empty array
 */
export function getCanonicalRoleJobAliases(slug: string): string[] {
  if (!CANONICAL_ROLE_SLUG_SET.has(slug)) {
    return [];
  }
  return CANONICAL_ROLE_JOB_ALIASES[slug as ProgrammaticRoleSlug] || [];
}

