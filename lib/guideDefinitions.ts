/**
 * Maps guide slugs to relevant definition slugs.
 * Each guide can have 3-7 related definitions.
 */
export const guideDefinitionsMap: Record<string, string[]> = {
  // Job Boards & Search
  "best-remote-job-boards": [
    "what-is-a-remote-job",
    "remote-first",
    "remote-friendly-company",
    "distributed-team",
    "global-hiring",
  ],
  "what-is-a-remote-job-board": [
    "what-is-a-remote-job",
    "remote-first",
    "remote-friendly-company",
    "global-hiring",
  ],
  "how-remote-job-boards-work": [
    "what-is-a-remote-job",
    "remote-hiring-pipeline",
    "async-recruitment",
    "global-hiring",
  ],
  "ai-powered-job-boards": [
    "what-is-a-remote-job",
    "remote-hiring-pipeline",
    "async-recruitment",
    "technical-screening",
  ],
  "remote-job-board-comparison": [
    "what-is-a-remote-job",
    "remote-first",
    "remote-friendly-company",
    "global-hiring",
  ],

  // Job Search & Application
  "how-to-find-remote-jobs": [
    "what-is-a-remote-job",
    "remote-first",
    "remote-friendly-company",
    "remote-hiring-pipeline",
    "remote-job-interview",
  ],
  "remote-job-search-tips": [
    "what-is-a-remote-job",
    "remote-job-interview",
    "technical-screening",
    "take-home-assignment",
    "remote-hiring-pipeline",
  ],
  "new-remote-job-search-tips": [
    "what-is-a-remote-job",
    "remote-job-interview",
    "technical-screening",
    "remote-hiring-pipeline",
    "remote-onboarding",
  ],
  "how-to-land-your-first-remote-job": [
    "what-is-a-remote-job",
    "remote-job-interview",
    "technical-screening",
    "take-home-assignment",
    "remote-onboarding",
  ],
  "how-to-avoid-remote-job-scams": [
    "what-is-a-remote-job",
    "remote-hiring-pipeline",
    "salary-transparency",
    "remote-compensation",
  ],
  "best-time-to-apply-for-remote-jobs": [
    "what-is-a-remote-job",
    "remote-hiring-pipeline",
    "async-recruitment",
    "global-hiring",
  ],

  // Role-Specific Guides
  "remote-software-engineer-jobs": [
    "what-is-a-remote-job",
    "distributed-team",
    "async-work",
    "technical-screening",
    "take-home-assignment",
    "remote-compensation",
  ],
  "remote-product-designer-jobs": [
    "what-is-a-remote-job",
    "distributed-team",
    "async-work",
    "remote-brainstorming",
    "async-feedback",
    "remote-compensation",
  ],
  "remote-marketing-jobs": [
    "what-is-a-remote-job",
    "distributed-team",
    "async-work",
    "remote-communication",
    "remote-project-management",
    "remote-compensation",
  ],
  "remote-customer-support-jobs": [
    "what-is-a-remote-job",
    "distributed-team",
    "timezone-independent-work",
    "follow-the-sun-workflow",
    "remote-communication",
    "remote-compensation",
  ],
  "remote-data-analyst-jobs": [
    "what-is-a-remote-job",
    "distributed-team",
    "async-work",
    "deep-work",
    "remote-project-management",
    "remote-compensation",
  ],

  // Companies
  "top-companies-hiring-remotely": [
    "remote-first",
    "remote-friendly-company",
    "distributed-team",
    "global-hiring",
    "remote-culture",
  ],
  "fully-remote-companies": [
    "remote-first",
    "distributed-team",
    "async-work",
    "remote-culture",
    "remote-company-handbook",
  ],
  "companies-hiring-remotely-for-beginners": [
    "remote-friendly-company",
    "remote-onboarding",
    "remote-mentorship",
    "remote-career-growth",
    "remote-compensation",
  ],

  // Remote Work Concepts
  "remote-work-benefits": [
    "what-is-a-remote-job",
    "remote-first",
    "remote-work-productivity",
    "deep-work",
    "remote-autonomy",
  ],
  "remote-work-vs-office": [
    "what-is-a-remote-job",
    "hybrid-work",
    "remote-first",
    "remote-communication",
    "remote-culture",
  ],
  "remote-first": [
    "distributed-team",
    "async-work",
    "remote-culture",
    "remote-company-handbook",
    "documentation-culture",
  ],
  "distributed-team": [
    "remote-first",
    "async-work",
    "timezone-independent-work",
    "remote-communication",
    "remote-collaboration-tools",
  ],
  "async-work": [
    "remote-first",
    "distributed-team",
    "timezone-independent-work",
    "documentation-culture",
    "deep-work",
  ],
  "hybrid-work": [
    "remote-first",
    "remote-friendly-company",
    "remote-work-policy",
    "remote-communication",
  ],
  "remote-friendly-company": [
    "remote-first",
    "hybrid-work",
    "remote-work-policy",
    "remote-culture",
  ],

  // Interview & Hiring
  "what-is-ats": [
    "remote-hiring-pipeline",
    "async-recruitment",
    "technical-screening",
    "remote-job-interview",
  ],
  "what-is-a-remote-job": [
    "remote-first",
    "remote-friendly-company",
    "distributed-team",
    "async-work",
    "remote-work-productivity",
  ],
  "timezone-independent-work": [
    "async-work",
    "distributed-team",
    "follow-the-sun-workflow",
    "remote-time-zone-mapping",
    "deep-work",
  ],
  "deep-work": [
    "async-work",
    "remote-work-productivity",
    "remote-autonomy",
    "timezone-independent-work",
  ],
  "take-home-assignment": [
    "technical-screening",
    "remote-job-interview",
    "remote-hiring-pipeline",
    "async-recruitment",
  ],
  "technical-screening": [
    "remote-job-interview",
    "take-home-assignment",
    "remote-hiring-pipeline",
    "async-recruitment",
  ],
  "remote-onboarding": [
    "remote-onboarding-checklist",
    "remote-mentorship",
    "remote-culture",
    "documentation-culture",
    "remote-company-handbook",
  ],
  "remote-job-interview": [
    "technical-screening",
    "take-home-assignment",
    "remote-hiring-pipeline",
    "virtual-meetings",
    "remote-communication",
  ],

  // Compensation & HR
  "salary-transparency": [
    "remote-compensation",
    "global-hiring",
    "remote-work-policy",
    "remote-people-ops",
  ],
  "remote-compensation": [
    "salary-transparency",
    "global-hiring",
    "employer-of-record",
    "remote-payroll",
  ],
  "global-hiring": [
    "distributed-team",
    "employer-of-record",
    "remote-payroll",
    "remote-contractor-model",
    "remote-compensation",
  ],

  // Lifestyle & Wellness
  "digital-nomad": [
    "what-is-a-remote-job",
    "timezone-independent-work",
    "async-work",
    "coworking-space",
    "remote-work-productivity",
  ],
  "coworking-space": [
    "digital-nomad",
    "ergonomic-home-office",
    "remote-work-productivity",
    "deep-work",
  ],
  "ergonomic-home-office": [
    "remote-work-productivity",
    "deep-work",
    "remote-equipment-provisioning",
    "remote-expense-policy",
  ],
  "remote-work-productivity": [
    "deep-work",
    "async-work",
    "remote-autonomy",
    "remote-kpis",
    "remote-time-zone-mapping",
  ],
  "remote-work-burnout": [
    "remote-work-productivity",
    "remote-autonomy",
    "remote-employee-engagement",
    "remote-rituals",
    "remote-work-policy",
  ],

  // Communication & Culture
  "remote-culture": [
    "remote-first",
    "documentation-culture",
    "remote-rituals",
    "remote-team-building",
    "remote-company-handbook",
  ],
  "remote-communication": [
    "async-work",
    "remote-etiquette",
    "async-etiquette",
    "virtual-meetings",
    "documentation-culture",
  ],
  "virtual-meetings": [
    "remote-communication",
    "remote-etiquette",
    "async-status-updates",
    "remote-standups",
  ],
};
