import { ProgrammaticRoleConfig } from "../types";

interface RoleOverviewBlockProps {
  config: ProgrammaticRoleConfig;
}

/**
 * Static mapping for typical seniority levels per role group (v1)
 * TODO: Future enhancement - integrate with semantic context or role config
 */
const seniorityBySlug: Record<string, string> = {
  // Frontend / UI
  "react-developer": "Mid–Senior",
  "frontend-developer": "Mid–Senior",
  "react-native-developer": "Mid–Senior",
  "ui-developer": "Mid–Senior",
  "javascript-developer": "Mid–Senior",
  // Backend / Fullstack
  "backend-developer": "Mid–Senior",
  "fullstack-developer": "Mid–Senior",
  "nodejs-developer": "Mid–Senior",
  "python-developer": "Mid–Senior",
  "golang-developer": "Mid–Senior",
  "software-engineer": "Mid–Senior",
  // Mobile
  "mobile-developer": "Mid–Senior",
  "android-developer": "Mid–Senior",
  "ios-developer": "Mid–Senior",
  // Cloud / DevOps
  "devops-engineer": "Mid–Senior",
  "site-reliability-engineer": "Senior",
  "cloud-engineer": "Mid–Senior",
  "infrastructure-engineer": "Mid–Senior",
  // Data
  "data-engineer": "Mid–Senior",
  // Other roles
  "product-manager": "Mid–Senior",
  "sales-representative": "Junior–Mid",
  "marketing-specialist": "Junior–Mid",
  "social-media-manager": "Junior–Mid",
  "copywriter": "Junior–Mid",
  "customer-success-manager": "Mid–Senior",
  "data-entry": "Entry–Mid",
  "virtual-assistant": "Entry–Mid",
  "customer-support": "Entry–Mid",
};

/**
 * Static mapping for tech snapshot chips per role (v1)
 * TODO: Future enhancement - integrate with semantic context skills array
 */
const techSnapshotBySlug: Record<string, string[]> = {
  // Frontend / UI
  "react-developer": ["React", "TypeScript", "Frontend", "Next.js"],
  "frontend-developer": ["JavaScript", "TypeScript", "Frontend", "CSS"],
  "react-native-developer": ["React Native", "Mobile", "TypeScript", "iOS", "Android"],
  "ui-developer": ["UI/UX", "Design Systems", "Frontend", "CSS"],
  "javascript-developer": ["JavaScript", "TypeScript", "Frontend", "Node.js"],
  // Backend / Fullstack
  "backend-developer": ["Node.js", "API Design", "Databases", "Backend"],
  "fullstack-developer": ["Full Stack", "React", "Node.js", "Databases"],
  "nodejs-developer": ["Node.js", "JavaScript", "Backend", "APIs"],
  "python-developer": ["Python", "Backend", "APIs", "Data"],
  "golang-developer": ["Go", "Backend", "APIs", "Cloud"],
  "software-engineer": ["Software Engineering", "Full Stack", "APIs", "Cloud"],
  // Mobile
  "mobile-developer": ["Mobile", "iOS", "Android", "Cross-platform"],
  "android-developer": ["Android", "Kotlin", "Java", "Mobile"],
  "ios-developer": ["iOS", "Swift", "Objective-C", "Mobile"],
  // Cloud / DevOps
  "devops-engineer": ["DevOps", "CI/CD", "Cloud", "Infrastructure"],
  "site-reliability-engineer": ["SRE", "Reliability", "Monitoring", "Cloud"],
  "cloud-engineer": ["Cloud", "AWS", "Infrastructure", "DevOps"],
  "infrastructure-engineer": ["Infrastructure", "Cloud", "DevOps", "Networking"],
  // Data
  "data-engineer": ["Data Engineering", "ETL", "Databases", "Big Data"],
  // Other roles - generic fallbacks
  "product-manager": ["Product Strategy", "Roadmap", "Agile", "Analytics"],
  "sales-representative": ["Sales", "CRM", "B2B", "Remote Sales"],
  "marketing-specialist": ["Digital Marketing", "SEO", "Analytics", "Campaigns"],
  "social-media-manager": ["Social Media", "Content", "Analytics", "Engagement"],
  "copywriter": ["Copywriting", "Content", "SEO", "Marketing"],
  "customer-success-manager": ["Customer Success", "SaaS", "Retention", "Analytics"],
  "data-entry": ["Data Entry", "Administrative", "Accuracy", "Remote Work"],
  "virtual-assistant": ["Administrative", "Remote Work", "Organization", "Communication"],
  "customer-support": ["Customer Support", "Help Desk", "Communication", "Remote Work"],
};

function getSeniorityBadge(slug: string): string | null {
  return seniorityBySlug[slug] || null;
}

function getTechSnapshot(slug: string): string[] {
  return techSnapshotBySlug[slug] || ["Remote work", "Async teams", "Global opportunities"];
}

function getBlurb(seoDescription: string, label: string): string {
  if (seoDescription && seoDescription.trim().length > 0) {
    // Truncate if too long (max ~200 chars for blurb)
    const maxLength = 200;
    if (seoDescription.length > maxLength) {
      return seoDescription.substring(0, maxLength).trim() + "...";
    }
    return seoDescription;
  }
  // Fallback generic blurb
  return `Discover remote ${label.toLowerCase()} opportunities from verified companies worldwide. Work from anywhere and join a global community of professionals.`;
}

export function RoleOverviewBlock({ config }: RoleOverviewBlockProps) {
  const blurb = getBlurb(config.seoDescription, config.label);
  const seniority = getSeniorityBadge(config.slug);
  const techSnapshot = getTechSnapshot(config.slug);

  return (
    <section className="mb-8">
      <h1 className="text-[26px] leading-tight sm:text-3xl md:text-4xl lg:text-5xl xl:text-6xl font-bold tracking-tight text-slate-900 dark:text-slate-50 mb-4">{config.h1}</h1>

      {/* Short SEO blurb */}
      <p className="mt-2 max-w-xl text-sm sm:text-base text-slate-700 dark:text-slate-300 mb-4">
        {blurb}
      </p>

      {/* Badges row */}
      <div className="flex flex-wrap gap-2 mb-6">
        <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200">
          ✓ Remote-friendly
        </span>
        {seniority && (
          <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200">
            {seniority} level
          </span>
        )}
      </div>

      {/* Tech snapshot chips */}
      {techSnapshot.length > 0 && (
        <div className="mt-4">
          <p className="text-sm font-medium text-slate-700 dark:text-slate-400 mb-3">
            Key skills & technologies:
          </p>
          <div className="flex flex-wrap gap-1.5">
            {techSnapshot.map((tech, index) => (
              <span
                key={index}
                className="inline-flex items-center px-2.5 py-1 rounded-md text-xs font-medium bg-slate-100 text-slate-700 dark:bg-slate-800/80 dark:text-slate-300"
              >
                {tech}
              </span>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}

