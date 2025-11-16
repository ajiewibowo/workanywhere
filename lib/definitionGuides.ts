/**
 * Maps definition slugs to relevant guide slugs.
 * This is the reverse of guideDefinitionsMap - allowing definitions to link to related guides.
 * Each definition can have 2-7 related guides.
 */
export const definitionGuidesMap: Record<string, string[]> = {
  // Core Remote Work Concepts
  "what-is-a-remote-job": [
    "what-is-a-remote-job",
    "how-to-find-remote-jobs",
    "remote-work-benefits",
    "remote-work-vs-office",
    "how-to-land-your-first-remote-job",
    "digital-nomad",
  ],
  "remote-first": [
    "remote-first",
    "fully-remote-companies",
    "distributed-team",
    "top-companies-hiring-remotely",
    "remote-work-vs-office",
    "remote-culture",
  ],
  "remote-friendly-company": [
    "remote-friendly-company",
    "top-companies-hiring-remotely",
    "hybrid-work",
    "companies-hiring-remotely-for-beginners",
    "how-to-find-remote-jobs",
  ],
  "distributed-team": [
    "distributed-team",
    "remote-first",
    "async-work",
    "fully-remote-companies",
    "global-hiring",
    "remote-software-engineer-jobs",
  ],
  "global-hiring": [
    "global-hiring",
    "top-companies-hiring-remotely",
    "remote-compensation",
    "best-remote-job-boards",
    "best-time-to-apply-for-remote-jobs",
  ],
  "async-work": [
    "async-work",
    "distributed-team",
    "timezone-independent-work",
    "remote-work-productivity",
    "deep-work",
    "remote-communication",
  ],

  // Work Styles & Productivity
  "hybrid-work": [
    "hybrid-work",
    "remote-work-vs-office",
    "remote-friendly-company",
    "remote-work-benefits",
  ],
  "deep-work": [
    "deep-work",
    "remote-work-productivity",
    "async-work",
    "timezone-independent-work",
    "ergonomic-home-office",
  ],
  "remote-work-productivity": [
    "remote-work-productivity",
    "deep-work",
    "async-work",
    "ergonomic-home-office",
    "remote-work-burnout",
  ],
  "timezone-independent-work": [
    "timezone-independent-work",
    "async-work",
    "distributed-team",
    "remote-customer-support-jobs",
    "digital-nomad",
  ],
  "remote-autonomy": [
    "remote-work-productivity",
    "deep-work",
    "remote-work-benefits",
    "remote-work-burnout",
  ],
  "follow-the-sun-workflow": [
    "timezone-independent-work",
    "distributed-team",
    "remote-customer-support-jobs",
    "global-hiring",
  ],

  // Job Search & Hiring
  "remote-hiring-pipeline": [
    "how-remote-job-boards-work",
    "ai-powered-job-boards",
    "what-is-ats",
    "remote-job-search-tips",
    "how-to-land-your-first-remote-job",
  ],
  "async-recruitment": [
    "how-remote-job-boards-work",
    "ai-powered-job-boards",
    "what-is-ats",
    "take-home-assignment",
    "technical-screening",
  ],
  "remote-job-interview": [
    "remote-job-interview",
    "how-to-land-your-first-remote-job",
    "remote-job-search-tips",
    "technical-screening",
    "take-home-assignment",
  ],
  "technical-screening": [
    "technical-screening",
    "take-home-assignment",
    "remote-job-interview",
    "remote-software-engineer-jobs",
    "what-is-ats",
  ],
  "take-home-assignment": [
    "take-home-assignment",
    "technical-screening",
    "remote-job-interview",
    "remote-software-engineer-jobs",
    "how-to-land-your-first-remote-job",
  ],

  // Onboarding & Career Growth
  "remote-onboarding": [
    "remote-onboarding",
    "companies-hiring-remotely-for-beginners",
    "how-to-land-your-first-remote-job",
    "new-remote-job-search-tips",
  ],
  "remote-onboarding-checklist": [
    "remote-onboarding",
    "companies-hiring-remotely-for-beginners",
    "fully-remote-companies",
  ],
  "remote-mentorship": [
    "companies-hiring-remotely-for-beginners",
    "remote-onboarding",
    "remote-career-growth",
  ],
  "remote-career-growth": [
    "companies-hiring-remotely-for-beginners",
    "remote-software-engineer-jobs",
    "remote-product-designer-jobs",
    "remote-marketing-jobs",
  ],

  // Compensation & HR
  "remote-compensation": [
    "remote-compensation",
    "salary-transparency",
    "global-hiring",
    "how-to-avoid-remote-job-scams",
    "remote-software-engineer-jobs",
  ],
  "salary-transparency": [
    "salary-transparency",
    "remote-compensation",
    "how-to-avoid-remote-job-scams",
    "best-remote-job-boards",
  ],
  "employer-of-record": [
    "global-hiring",
    "remote-compensation",
    "fully-remote-companies",
  ],
  "remote-payroll": [
    "global-hiring",
    "remote-compensation",
    "salary-transparency",
  ],
  "remote-contractor-model": [
    "global-hiring",
    "remote-compensation",
    "how-to-avoid-remote-job-scams",
  ],
  "remote-work-policy": [
    "hybrid-work",
    "remote-friendly-company",
    "salary-transparency",
    "remote-work-burnout",
  ],
  "remote-people-ops": [
    "salary-transparency",
    "global-hiring",
    "remote-onboarding",
  ],
  "remote-expense-policy": [
    "ergonomic-home-office",
    "remote-compensation",
    "fully-remote-companies",
  ],
  "remote-equipment-provisioning": [
    "ergonomic-home-office",
    "fully-remote-companies",
    "remote-onboarding",
  ],

  // Communication & Collaboration
  "remote-communication": [
    "remote-communication",
    "virtual-meetings",
    "async-work",
    "distributed-team",
    "remote-marketing-jobs",
  ],
  "virtual-meetings": [
    "virtual-meetings",
    "remote-communication",
    "remote-job-interview",
    "remote-culture",
  ],
  "remote-etiquette": [
    "remote-communication",
    "virtual-meetings",
    "remote-culture",
  ],
  "async-etiquette": [
    "remote-communication",
    "async-work",
    "distributed-team",
  ],
  "async-status-updates": [
    "virtual-meetings",
    "async-work",
    "remote-communication",
  ],
  "remote-standups": [
    "virtual-meetings",
    "async-work",
    "distributed-team",
  ],
  "async-feedback": [
    "remote-product-designer-jobs",
    "async-work",
    "remote-communication",
  ],
  "remote-brainstorming": [
    "remote-product-designer-jobs",
    "remote-communication",
    "virtual-meetings",
  ],
  "remote-collaboration-tools": [
    "distributed-team",
    "remote-communication",
    "async-work",
    "remote-work-productivity",
  ],
  "remote-project-management": [
    "remote-marketing-jobs",
    "remote-data-analyst-jobs",
    "distributed-team",
    "async-work",
  ],

  // Culture & Documentation
  "remote-culture": [
    "remote-culture",
    "remote-first",
    "fully-remote-companies",
    "top-companies-hiring-remotely",
    "remote-onboarding",
  ],
  "documentation-culture": [
    "remote-first",
    "async-work",
    "remote-culture",
    "remote-communication",
  ],
  "remote-company-handbook": [
    "fully-remote-companies",
    "remote-first",
    "remote-culture",
    "remote-onboarding",
  ],
  "remote-rituals": [
    "remote-culture",
    "remote-work-burnout",
    "virtual-meetings",
  ],
  "remote-team-building": [
    "remote-culture",
    "fully-remote-companies",
    "distributed-team",
  ],
  "remote-employee-engagement": [
    "remote-work-burnout",
    "remote-culture",
    "remote-rituals",
  ],

  // Lifestyle & Wellness
  "digital-nomad": [
    "digital-nomad",
    "what-is-a-remote-job",
    "coworking-space",
    "timezone-independent-work",
    "async-work",
  ],
  "coworking-space": [
    "coworking-space",
    "digital-nomad",
    "ergonomic-home-office",
    "remote-work-productivity",
  ],
  "ergonomic-home-office": [
    "ergonomic-home-office",
    "coworking-space",
    "remote-work-productivity",
    "deep-work",
  ],

  // Time Zone Management
  "remote-time-zone-mapping": [
    "timezone-independent-work",
    "remote-work-productivity",
    "distributed-team",
  ],

  // KPIs & Metrics
  "remote-kpis": [
    "remote-work-productivity",
    "distributed-team",
    "async-work",
  ],
};
