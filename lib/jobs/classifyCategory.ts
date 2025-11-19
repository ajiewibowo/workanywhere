// lib/jobs/classifyCategory.ts
import { JOB_CATEGORIES } from "@/data/jobCategories";

/**
 * Infer 1..N job categories from a job title.
 * Hasilnya berupa array slug yang cocok dengan JOB_CATEGORIES.
 */
export function inferJobCategoriesFromTitle(title: string): string[] {
  const t = title.toLowerCase();

  // Mapping keyword -> category slug
  const mapping: Record<string, string> = {
    // Engineering
    "frontend": "frontend-developer",
    "react": "frontend-developer",
    "next.js": "frontend-developer",
    "nextjs": "frontend-developer",

    "backend": "backend-developer",
    "node": "backend-developer",
    "go developer": "backend-developer",

    "fullstack": "fullstack-developer",
    "full-stack": "fullstack-developer",

    "ios": "ios-developer",
    "android": "android-developer",
    "mobile": "mobile-developer",

    "devops": "devops-engineer",
    "site reliability": "devops-engineer",
    "sre": "devops-engineer",

    "cloud": "cloud-engineer",
    "aws": "cloud-engineer",
    "gcp": "cloud-engineer",
    "azure": "cloud-engineer",

    "data scientist": "data-scientist",
    "data science": "data-scientist",
    "data analyst": "data-analyst",
    "analytics": "data-analyst",

    "machine learning": "machine-learning-engineer",
    "ml engineer": "machine-learning-engineer",
    "ai engineer": "ai-engineer",
    "artificial intelligence": "ai-engineer",

    "qa": "qa-engineer",
    "quality assurance": "qa-engineer",
    "test automation": "automation-engineer",

    "security engineer": "security-engineer",
    "cyber security": "cybersecurity",
    "cybersecurity": "cybersecurity",

    "network engineer": "network-engineer",
    "game developer": "game-developer",
    "unity": "game-developer",
    "unreal": "game-developer",

    "blockchain": "blockchain-developer",
    "web3": "web3-engineer",

    // Product / PM
    "product manager": "product-manager",
    "product management": "product-manager",
    "project manager": "project-manager",
    "scrum master": "scrum-master",
    "business analyst": "business-analyst",

    // Design
    "ui/ux": "ui-ux-designer",
    "ux designer": "ui-ux-designer",
    "ui designer": "ui-ux-designer",
    "product designer": "product-designer",
    "graphic designer": "graphic-designer",
    "motion designer": "motion-designer",

    // Marketing
    "marketing": "marketing",
    "performance marketer": "marketing",
    "growth marketer": "marketing",
    "seo": "seo-specialist",
    "search engine": "seo-specialist",
    "content writer": "content-writer",
    "copywriter": "copywriter",
    "social media": "social-media-manager",
    "brand manager": "brand-manager",
    "email marketing": "email-marketing",
    "newsletter": "email-marketing",
    "affiliate": "affiliate-marketing",

    // CS / Support
    "customer support": "customer-support",
    "support specialist": "customer-support",
    "customer success": "customer-success",
    "success manager": "customer-success",
    "technical support": "technical-support",
    "help desk": "technical-support",
    "virtual assistant": "virtual-assistant",
    "va": "virtual-assistant",

    // Sales
    "sales": "sales",
    "account executive": "sales",
    "account manager": "account-manager",
    "sdr": "sales-development-representative",
    "sdr ": "sales-development-representative",
    "sales development": "sales-development-representative",
    "business development": "business-development",
    "bdr": "business-development",

    // Finance
    "finance": "finance",
    "financial analyst": "financial-analyst",
    "accountant": "accounting",
    "bookkeeper": "bookkeeper",

    // HR
    "human resources": "human-resources",
    "hr ": "human-resources",
    "talent acquisition": "talent-acquisition",
    "recruiter": "recruiter",
    "recruiting": "recruiter",
    "hr manager": "hr-manager",

    // Ops
    "operations": "operations",
    "ops manager": "operations",
    "chief of staff": "chief-of-staff",
    "office manager": "office-manager",

    // Legal
    "legal": "legal",
    "paralegal": "paralegal",
    "compliance": "compliance",

    // Healthcare
    "nurse": "nurse",
    "medical writer": "medical-writer",
    "clinical": "clinical-research",

    // Education
    "teacher": "teacher",
    "tutor": "online-tutor",
    "curriculum": "curriculum-designer",

    // Content / Lang
    "writer": "writer",
    "editor": "editor",
    "translator": "translator",
    "localization": "localization",

    // General engineering
    "engineer": "engineering",
    "mechanical engineer": "mechanical-engineer",
    "electrical engineer": "electrical-engineer",
    "civil engineer": "civil-engineer",

    // Architecture / interior
    "architect": "architecture",
    "interior designer": "interior-designer",

    // Supply chain
    "supply chain": "supply-chain",
    "logistics": "logistics",
    "procurement": "procurement",

    // Seniority / type
    "no experience": "no-experience",
    "entry level": "entry-level",
    "junior": "junior",
    "senior": "senior",

    "part-time": "part-time",
    "part time": "part-time",
    "full-time": "full-time",
    "full time": "full-time",
    "contract": "contract",
    "intern": "internship",

    // Region (remote level)
    "europe": "remote-europe",
    "eu-only": "remote-europe",
    "us only": "remote-usa",
    "united states": "remote-usa",
    "asia": "remote-asia",
    "latam": "remote-latin-america",
    "latin america": "remote-latin-america",

    // Meta categories
    "non-tech": "non-tech",
    "ai ": "ai",
    "ml ": "ml",
    "cloud": "cloud",
    "web developer": "web-development",
    "front-end developer": "web-development",
    "creative": "creative",
    "manager": "management",
    "lead": "management",
    "head of": "management",
    "cto": "management",
    "cpo": "management",

    "startup": "startup",
    "saas": "saas",
  };

  const matched = new Set<string>();

  for (const keyword in mapping) {
    if (t.includes(keyword)) {
      matched.add(mapping[keyword]);
    }
  }

  // Jaga-jaga: filter hanya slug yang ada di master list
  const valid = Array.from(matched).filter((slug) =>
    JOB_CATEGORIES.includes(slug),
  );

  return valid;
}

