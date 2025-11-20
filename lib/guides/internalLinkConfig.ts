export interface InternalLinkTarget {
  phrase: string; // human-readable anchor text (lowercase)
  slug: string;   // target guide slug (without /guides prefix)
}

export const INTERNAL_LINK_TARGETS: InternalLinkTarget[] = [
  // High-value job category guides
  {
    phrase: "remote software engineer jobs",
    slug: "remote-software-engineer-jobs",
  },
  {
    phrase: "remote frontend developer jobs",
    slug: "remote-frontend-developer-jobs",
  },
  {
    phrase: "remote backend developer jobs",
    slug: "remote-backend-developer-jobs",
  },
  {
    phrase: "remote product manager jobs",
    slug: "remote-product-manager-jobs",
  },
  {
    phrase: "remote project manager jobs",
    slug: "remote-project-manager-jobs",
  },
  {
    phrase: "remote data analyst jobs",
    slug: "remote-data-analyst-jobs",
  },
  {
    phrase: "remote ai engineer jobs",
    slug: "remote-ai-engineer-jobs",
  },
  {
    phrase: "remote customer success jobs",
    slug: "remote-customer-success-jobs",
  },
  {
    phrase: "remote customer support jobs",
    slug: "remote-customer-support-jobs",
  },
  {
    phrase: "remote virtual assistant jobs",
    slug: "remote-virtual-assistant-jobs",
  },

  // Career resources
  {
    phrase: "remote resume guide",
    slug: "remote-resume-guide",
  },
  {
    phrase: "remote-friendly resume",
    slug: "remote-friendly-resume",
  },
  {
    phrase: "remote interview questions",
    slug: "remote-interview-questions",
  },
  {
    phrase: "remote cover letter guide",
    slug: "remote-cover-letter-guide",
  },
  {
    phrase: "best remote job boards",
    slug: "best-remote-job-boards",
  },

  // Location & visa guides
  {
    phrase: "remote work visas",
    slug: "remote-work-visas-2025",
  },
  {
    phrase: "digital nomad visas",
    slug: "remote-work-visas-2025",
  },
  {
    phrase: "best countries for digital nomads",
    slug: "best-countries-digital-nomads",
  },

  // Work methodology guides
  {
    phrase: "async work explained",
    slug: "async-work-explained",
  },
  {
    phrase: "async work best practices",
    slug: "async-work-best-practices",
  },
];
