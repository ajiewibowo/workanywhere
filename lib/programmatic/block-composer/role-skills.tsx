import { ProgrammaticRoleSlug } from "../types";
import { getRoleMetrics } from "../data/role-metrics";
import { getSkillMeta } from "@/lib/seo/skill-registry";
import { ROLE_ALIAS_MAP } from "../roles/role-alias-map";
import Link from "next/link";
import { readFileSync } from "fs";
import { join } from "path";

interface RoleSkillsBlockProps {
  roleSlug: ProgrammaticRoleSlug;
}

/**
 * Static mapping for skills per role (v1)
 * TODO: Phase 6 - integrate with Semantic Context Engine
 * 
 * Each role should have 5-12 skills for optimal SEO and UX.
 * Skills are normalized (lowercase, no duplicates).
 */
const skillsBySlug: Record<string, string[]> = {
  // Frontend / UI
  "react-developer": [
    "React",
    "TypeScript",
    "JavaScript",
    "JSX",
    "Redux",
    "Next.js",
    "HTML",
    "CSS",
    "Frontend Development",
    "Component Architecture",
  ],
  "frontend-developer": [
    "JavaScript",
    "TypeScript",
    "HTML",
    "CSS",
    "SASS",
    "Responsive Design",
    "Webpack",
    "React",
    "Vue",
    "Angular",
    "Frontend Architecture",
  ],
  "react-native-developer": [
    "React Native",
    "Mobile Development",
    "TypeScript",
    "iOS",
    "Android",
    "Cross-platform",
    "Mobile UI/UX",
    "Native Modules",
  ],
  "ui-developer": [
    "UI/UX Design",
    "Design Systems",
    "Frontend Development",
    "CSS",
    "HTML",
    "Accessibility",
    "Prototyping",
    "User Research",
  ],
  "javascript-developer": [
    "JavaScript",
    "TypeScript",
    "Frontend Development",
    "Node.js",
    "ES6+",
    "Async Programming",
    "DOM Manipulation",
    "API Integration",
  ],
  // Backend / Fullstack
  "backend-developer": [
    "Node.js",
    "Python",
    "API Design",
    "Databases",
    "REST API",
    "GraphQL",
    "Microservices",
    "Database Design",
    "SQL",
    "System Architecture",
  ],
  "fullstack-developer": [
    "Full Stack Development",
    "React",
    "Node.js",
    "TypeScript",
    "Databases",
    "REST API",
    "HTML",
    "CSS",
    "Git",
    "Testing",
    "System Design",
  ],
  "nodejs-developer": [
    "Node.js",
    "TypeScript",
    "JavaScript",
    "Express",
    "NestJS",
    "MongoDB",
    "Redis",
    "Microservices",
    "REST API",
    "Backend Architecture",
  ],
  "python-developer": [
    "Python",
    "Django",
    "FastAPI",
    "Flask",
    "SQL",
    "Pytest",
    "REST API",
    "PostgreSQL",
    "Docker",
    "Backend Development",
  ],
  "golang-developer": [
    "Go",
    "Golang",
    "Microservices",
    "SQL",
    "Distributed Systems",
    "gRPC",
    "PostgreSQL",
    "Docker",
    "Kubernetes",
    "REST API",
  ],
  "software-engineer": [
    "Software Engineering",
    "Full Stack Development",
    "APIs",
    "Cloud",
    "System Design",
    "Code Review",
    "Testing",
    "Version Control",
  ],
  // Mobile
  "mobile-developer": [
    "Mobile Development",
    "iOS",
    "Android",
    "Cross-platform",
    "Mobile UI/UX",
    "App Architecture",
    "Performance Optimization",
  ],
  "android-developer": [
    "Android",
    "Kotlin",
    "Java",
    "Mobile Development",
    "Android Studio",
    "Material Design",
    "Jetpack",
    "App Architecture",
  ],
  "ios-developer": [
    "iOS",
    "Swift",
    "Objective-C",
    "Mobile Development",
    "Xcode",
    "UIKit",
    "SwiftUI",
    "App Architecture",
  ],
  // Cloud / DevOps
  "devops-engineer": [
    "DevOps",
    "CI/CD",
    "Cloud",
    "Infrastructure",
    "Docker",
    "Kubernetes",
    "AWS",
    "Terraform",
    "Monitoring",
    "Automation",
  ],
  "site-reliability-engineer": [
    "SRE",
    "Reliability",
    "Monitoring",
    "Cloud",
    "Incident Response",
    "Automation",
    "Performance",
    "System Reliability",
  ],
  "cloud-engineer": [
    "Cloud",
    "AWS",
    "Infrastructure",
    "DevOps",
    "Terraform",
    "Kubernetes",
    "Cloud Architecture",
    "Scalability",
  ],
  "infrastructure-engineer": [
    "Infrastructure",
    "Cloud",
    "DevOps",
    "Networking",
    "Terraform",
    "Kubernetes",
    "System Architecture",
    "Automation",
  ],
  // Data
  "data-engineer": [
    "Data Engineering",
    "ETL",
    "Databases",
    "Big Data",
    "SQL",
    "Python",
    "Data Pipelines",
    "Data Warehousing",
  ],
  // Other roles - generic fallbacks
  "product-manager": [
    "Product Strategy",
    "Roadmap",
    "Agile",
    "Analytics",
    "User Research",
    "Product Discovery",
    "Stakeholder Management",
  ],
  "sales-representative": [
    "Sales",
    "CRM",
    "B2B",
    "Remote Sales",
    "Lead Generation",
    "Closing Deals",
    "Customer Relations",
  ],
  "marketing-specialist": [
    "Digital Marketing",
    "SEO",
    "Analytics",
    "Campaigns",
    "Content Marketing",
    "Social Media",
    "Marketing Strategy",
  ],
  "social-media-manager": [
    "Social Media",
    "Content",
    "Analytics",
    "Engagement",
    "Community Management",
    "Brand Management",
    "Social Strategy",
  ],
  "copywriter": [
    "Copywriting",
    "Content",
    "SEO",
    "Marketing",
    "Content Strategy",
    "Brand Voice",
    "Writing",
  ],
  "customer-success-manager": [
    "Customer Success",
    "SaaS",
    "Retention",
    "Analytics",
    "Account Management",
    "Customer Relations",
    "Onboarding",
  ],
  "data-entry": [
    "Data Entry",
    "Administrative",
    "Accuracy",
    "Remote Work",
    "Data Management",
    "Office Software",
  ],
  "virtual-assistant": [
    "Administrative",
    "Remote Work",
    "Organization",
    "Communication",
    "Time Management",
    "Customer Service",
  ],
  "customer-support": [
    "Customer Support",
    "Help Desk",
    "Communication",
    "Remote Work",
    "Problem Solving",
    "Customer Service",
  ],
};

/**
 * Get skills array for a given slug
 * Returns fallback generic skills if slug not found
 */
export function getSkillsForSlug(slug: string): string[] {
  return skillsBySlug[slug] || [
    "Remote Work",
    "Communication",
    "Collaboration",
    "Problem Solving",
    "Time Management",
  ];
}

/**
 * Get allowed skill slugs from audit result
 * Returns Set of slugs that have jobs (ok_with_jobs)
 */
function getAllowedSkillSlugs(): Set<string> {
  try {
    const auditPath = join(process.cwd(), "data", "skill-discovery-status.json");
    const auditData = JSON.parse(readFileSync(auditPath, "utf-8"));
    return new Set(auditData.ok_with_jobs || []);
  } catch (error) {
    // Fail safe: if audit file is missing, allow nothing
    return new Set();
  }
}

/**
 * RoleSkillsBlock component
 * Displays key skills for a role as chips/badges
 * Now wired to ROLE_METRICS (dominantTech/topSkills) + skill registry
 * Promoted skills are clickable and link to /remote-jobs/{skill-slug}
 * Only skills with jobs (ok_with_jobs) are clickable
 */
export async function RoleSkillsBlock({ roleSlug }: RoleSkillsBlockProps) {
  // Fetch role metrics to get real skill data
  const metricsRole = ROLE_ALIAS_MAP[roleSlug] ?? roleSlug;
  const metrics = await getRoleMetrics(metricsRole);

  // Priority: dominantTech, fallback to topSkills
  const skills =
    metrics.dominantTech?.length > 0
      ? metrics.dominantTech
      : metrics.topSkills ?? [];

  // Fallback to static skills if no metrics available
  const finalSkills = skills.length > 0 ? skills : getSkillsForSlug(roleSlug);

  // Don't render if no skills
  if (finalSkills.length === 0) {
    return null;
  }

  // Get allowed skill slugs from audit
  const allowedSlugs = getAllowedSkillSlugs();

  return (
    <section className="rounded-2xl bg-wa-surface-1 border border-wa-subtle shadow-sm p-4 sm:p-6 transition-all duration-200">
      <h2 className="text-base font-semibold mb-4 text-wa-primary">
        Core Skills & Technologies
      </h2>
      <div className="flex flex-wrap gap-2">
        {finalSkills.map((skill, index) => {
          // Check skill registry for promoted status
          const meta = getSkillMeta(skill);
          const isPromoted = meta?.status === "PROMOTED";
          const hasJobs = meta?.slug ? allowedSlugs.has(meta.slug) : false;
          
          // Only clickable if promoted AND has jobs
          const isClickable = isPromoted && hasJobs;
          const href = isClickable ? `/remote-jobs/${meta!.slug}` : null;

          // Render as Link if clickable, otherwise as span
          if (href) {
            return (
              <Link
                key={index}
                href={href}
                className="inline-flex items-center px-3 py-1.5 rounded-md text-sm font-medium bg-wa-surface-2 text-wa-secondary border border-wa-subtle hover:border-wa-primary hover:bg-wa-surface-3 transition-colors"
              >
                {skill}
              </Link>
            );
          }

          return (
            <span
              key={index}
              className="inline-flex items-center px-3 py-1.5 rounded-md text-sm font-medium bg-wa-surface-2 text-wa-secondary border border-wa-subtle"
            >
              {skill}
            </span>
          );
        })}
      </div>
    </section>
  );
}

