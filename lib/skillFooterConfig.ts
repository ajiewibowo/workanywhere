export type FooterSkillConfig = {
  slug: string;
  label: string;
};

/**
 * Config untuk footer "Browse by skills"
 * Hanya skill yang memang punya landing page /remote-jobs/[slug]
 * 
 * EXCLUDED: mongodb, docker, css (karena page-nya masih kosong/belum matang)
 */
export const FOOTER_SKILL_CONFIG: FooterSkillConfig[] = [
  // TECH (campuran)
  { slug: "python", label: "Python" },
  { slug: "sql", label: "SQL" },
  { slug: "aws", label: "AWS" },
  { slug: "typescript", label: "TypeScript" },
  { slug: "react", label: "React" },
  { slug: "javascript", label: "JavaScript" },
  { slug: "kubernetes", label: "Kubernetes" },
  { slug: "postgresql", label: "PostgreSQL" },
  { slug: "git", label: "Git" },
  { slug: "go", label: "Go" },
  { slug: "php", label: "PHP" },
  { slug: "ruby", label: "Ruby" },
  { slug: "nodejs", label: "Node.js" },
  { slug: "nextjs", label: "Next.js" },
  { slug: "figma", label: "Figma" },
  { slug: "seo", label: "SEO" },

  // NON-DEV / GENERIC SKILLS (yang SUDAH punya page & relevan)
  { slug: "communication", label: "Communication" },
  { slug: "project-management", label: "Project Management" },
  { slug: "data-analysis", label: "Data Analysis" },
  { slug: "problem-solving", label: "Problem Solving" },
];

/**
 * @deprecated Use FOOTER_SKILL_CONFIG instead
 */
export const TECH_SKILL_CONFIG: FooterSkillConfig[] = [];

/**
 * @deprecated Use FOOTER_SKILL_CONFIG instead
 */
export const NON_TECH_SKILL_CONFIG: FooterSkillConfig[] = [];

