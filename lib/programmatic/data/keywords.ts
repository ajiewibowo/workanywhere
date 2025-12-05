// lib/programmatic/data/keywords.ts

/**
 * WA.pro Canonical Keyword Dictionary V2
 * ----------------------------------------------
 * 20 canonical keywords for Phase 10 & 11
 * Each keyword includes:
 * - slug (URL identifier)
 * - title (H1)
 * - intent (search intent category)
 * - problems (user pain points)
 * - ai_subqueries (5-7 atomic questions for AI blocks)
 * - modifiers (SEO modifiers)
 * - description (meta description base)
 * - faq (common questions)
 * - related_keywords (internal linking)
 * - related_categories (category hubs)
 */

export interface Keyword {
  slug: string;
  title: string;
  intent: string;
  problems: string[];
  ai_subqueries: string[];
  modifiers: string[];
  description: string;
  faq: string[];
  related_keywords: string[];
  related_categories: string[];
}

export const KEYWORDS: Keyword[] = [
  {
    slug: "entry-level-remote-jobs",
    title: "Entry Level Remote Jobs",
    intent: "entry-level",
    problems: [
      "lack of experience",
      "career switching",
      "no degree requirements"
    ],
    ai_subqueries: [
      "What are common entry-level remote jobs?",
      "How to start working remotely with no experience?",
      "Best companies hiring beginner remote workers",
      "Beginner-friendly remote skills to learn",
      "Is it realistic to get an entry-level remote job?"
    ],
    modifiers: ["2025", "junior", "no-degree", "beginner"],
    description: "Beginner-friendly remote jobs you can apply for with minimal experience.",
    faq: [
      "How do I qualify for entry-level remote roles?",
      "Are entry-level remote jobs competitive?"
    ],
    related_keywords: ["no-experience-remote-jobs"],
    related_categories: ["general-remote-work"]
  },
  {
    slug: "no-experience-remote-jobs",
    title: "No Experience Remote Jobs",
    intent: "no-experience",
    problems: ["no background", "first remote job"],
    ai_subqueries: [
      "What remote jobs hire without experience?",
      "Which remote jobs are easiest to start?",
      "Is remote work possible without a degree?",
      "Best entry-level remote industries",
      "Tips to get a remote job with no experience"
    ],
    modifiers: ["2025", "beginner", "junior"],
    description: "Remote jobs that require no formal experience or degree.",
    faq: ["Can I get hired remotely with zero experience?"],
    related_keywords: ["entry-level-remote-jobs"],
    related_categories: ["general-remote-work"]
  },
  {
    slug: "remote-virtual-assistant",
    title: "Remote Virtual Assistant Jobs",
    intent: "assistant",
    problems: ["no tech skills", "flexible work"],
    ai_subqueries: [
      "What does a virtual assistant do?",
      "Is virtual assistant a good remote job for beginners?",
      "What skills does a VA need?",
      "How much do remote virtual assistants earn?",
      "How to get your first VA job"
    ],
    modifiers: ["2025", "part-time"],
    description: "Virtual assistant roles handling admin, scheduling, and support tasks.",
    faq: ["How do I start as a virtual assistant?"],
    related_keywords: ["remote-administrative-assistant"],
    related_categories: ["operations"]
  },
  {
    slug: "remote-customer-support",
    title: "Remote Customer Support Jobs",
    intent: "customer-support",
    problems: ["high volume inquiries", "soft skills"],
    ai_subqueries: [
      "What skills are needed for remote customer support?",
      "Do customer support jobs allow flexible hours?",
      "Is customer support a good remote job for beginners?",
      "Best industries hiring remote support reps",
      "What tools do remote support agents use?"
    ],
    modifiers: ["chat", "email", "voice"],
    description: "Customer support roles handling chat, email, and phone inquiries remotely.",
    faq: ["Do remote support jobs require typing tests?"],
    related_keywords: ["entry-level-remote-jobs"],
    related_categories: ["customer-service"]
  },
  {
    slug: "remote-data-entry",
    title: "Remote Data Entry Jobs",
    intent: "data-entry",
    problems: ["low pay", "scams", "repetitive work"],
    ai_subqueries: [
      "Are remote data entry jobs legitimate?",
      "What companies hire data entry clerks?",
      "Typing speed required for data entry",
      "Is data entry good for beginners?",
      "What tools are used for data entry?"
    ],
    modifiers: ["typing", "excel"],
    description: "Data entry jobs focused on inputting, organizing, and validating data.",
    faq: ["Do I need fast typing to get data entry jobs?"],
    related_keywords: ["no-experience-remote-jobs"],
    related_categories: ["operations"]
  },
  {
    slug: "remote-administrative-assistant",
    title: "Remote Administrative Assistant Jobs",
    intent: "administration",
    problems: ["organizational skills", "busy schedules"],
    ai_subqueries: [
      "What does a remote admin assistant do?",
      "Are admin assistant roles beginner-friendly?",
      "What software do admin assistants use?",
      "Is admin work fully remote?",
      "How to qualify for admin assistant jobs"
    ],
    modifiers: ["2025", "part-time"],
    description: "Administrative assistant roles focused on supporting operations and scheduling.",
    faq: ["Do I need prior office experience?"],
    related_keywords: ["remote-virtual-assistant"],
    related_categories: ["operations"]
  },
  {
    slug: "remote-project-manager",
    title: "Remote Project Manager Jobs",
    intent: "project-management",
    problems: ["communication", "deadlines"],
    ai_subqueries: [
      "How do remote PMs manage teams?",
      "Do remote PM jobs require certifications?",
      "Best tools for remote project management",
      "Are PM roles fully remote?",
      "How much do remote project managers earn?"
    ],
    modifiers: ["PMP", "Scrum", "Agile"],
    description: "Project management roles for planning, tracking, and delivering work remotely.",
    faq: ["Is PMP required for remote PM roles?"],
    related_keywords: ["remote-product-manager"],
    related_categories: ["management"]
  },
  {
    slug: "remote-product-manager",
    title: "Remote Product Manager Jobs",
    intent: "product-management",
    problems: ["cross-team alignment", "strategy"],
    ai_subqueries: [
      "Are remote PM jobs common?",
      "Do product managers work fully remote?",
      "Best companies hiring remote PMs",
      "What skills do PMs need?",
      "How to transition into product management remotely"
    ],
    modifiers: ["senior", "junior", "2025"],
    description: "Product management roles focusing on strategy and delivery of digital products.",
    faq: ["Is product management remote-friendly?"],
    related_keywords: ["remote-project-manager"],
    related_categories: ["management"]
  },
  {
    slug: "remote-frontend-developer",
    title: "Remote Frontend Developer Jobs",
    intent: "software-dev",
    problems: ["tech interviews", "React ecosystem"],
    ai_subqueries: [
      "What skills do frontend developers need?",
      "Is frontend development good for remote work?",
      "Which companies hire remote React developers?",
      "Is frontend harder than backend?",
      "How to become a remote frontend dev"
    ],
    modifiers: ["react", "javascript", "typescript"],
    description: "Frontend development roles using React, TypeScript, and modern frameworks.",
    faq: ["Is React required for frontend remote jobs?"],
    related_keywords: ["remote-react-developer"],
    related_categories: ["software-development"]
  },
  {
    slug: "remote-backend-developer",
    title: "Remote Backend Developer Jobs",
    intent: "software-dev",
    problems: ["scaling", "architecture"],
    ai_subqueries: [
      "Which companies hire backend developers remotely?",
      "Is backend easier to do remotely than frontend?",
      "Languages used for backend remote jobs",
      "What backend frameworks are in demand?",
      "How to prepare for backend interviews"
    ],
    modifiers: ["nodejs", "python", "golang"],
    description: "Backend roles building APIs, databases, and system logic.",
    faq: ["Is Node.js enough for backend roles?"],
    related_keywords: ["remote-software-engineer"],
    related_categories: ["software-development"]
  },
  {
    slug: "remote-fullstack-developer",
    title: "Remote Fullstack Developer Jobs",
    intent: "software-dev",
    problems: ["context switching", "wide skillset"],
    ai_subqueries: [
      "What stack is common for remote fullstack developers?",
      "Do fullstack developers get paid more?",
      "Frontend vs backend for fullstack roles",
      "Is fullstack beginner-friendly?",
      "Remote companies hiring fullstack engineers"
    ],
    modifiers: ["react", "nodejs", "typescript"],
    description: "Fullstack roles combining frontend and backend work.",
    faq: ["Do I need backend experience for fullstack jobs?"],
    related_keywords: ["remote-frontend-developer", "remote-backend-developer"],
    related_categories: ["software-development"]
  },
  {
    slug: "remote-software-engineer",
    title: "Remote Software Engineer Jobs",
    intent: "software-dev",
    problems: ["algorithm interviews", "system design"],
    ai_subqueries: [
      "What languages are best for remote software engineers?",
      "Do remote SWE jobs pay well?",
      "How to pass remote SWE interviews?",
      "Which companies hire remote engineers globally?",
      "Do remote SWE roles require LeetCode?"
    ],
    modifiers: ["senior", "junior", "global"],
    description: "General software engineering positions across multiple stacks.",
    faq: ["Is global remote hiring competitive?"],
    related_keywords: ["remote-frontend-developer", "remote-backend-developer"],
    related_categories: ["software-development"]
  },
  {
    slug: "remote-python-developer",
    title: "Remote Python Developer Jobs",
    intent: "software-dev",
    problems: ["AI demands", "API building"],
    ai_subqueries: [
      "Is Python still in demand for remote work?",
      "Best Python remote roles",
      "Frameworks Python devs should know",
      "Do Python devs need cloud skills?",
      "What salaries do Python developers earn?"
    ],
    modifiers: ["django", "fastapi", "ml"],
    description: "Python engineering roles for APIs, automation, and ML.",
    faq: ["Is Django enough for Python jobs?"],
    related_keywords: ["remote-software-engineer"],
    related_categories: ["software-development"]
  },
  {
    slug: "remote-react-developer",
    title: "Remote React Developer Jobs",
    intent: "software-dev",
    problems: ["rapid ecosystem changes"],
    ai_subqueries: [
      "Is React still the top choice for frontend?",
      "What React roles are fully remote?",
      "Do React developers need TypeScript?",
      "React vs Next.js for remote jobs",
      "What salaries do React developers earn?"
    ],
    modifiers: ["nextjs", "typescript"],
    description: "Frontend React development roles for modern web applications.",
    faq: ["Is React oversaturated?"],
    related_keywords: ["remote-frontend-developer"],
    related_categories: ["software-development"]
  },
  {
    slug: "remote-marketing-jobs",
    title: "Remote Marketing Jobs",
    intent: "marketing",
    problems: ["broad skills", "fast-changing platforms"],
    ai_subqueries: [
      "Are remote marketing jobs in demand?",
      "Which marketing specializations hire remotely?",
      "How to start a marketing career remotely?",
      "Do marketing roles require a degree?",
      "What tools do remote marketers use?"
    ],
    modifiers: ["seo", "content", "growth"],
    description: "Marketing roles including SEO, content, paid ads, and growth strategy.",
    faq: ["Is marketing a good remote-friendly field?"],
    related_keywords: ["remote-content-writer"],
    related_categories: ["marketing"]
  },
  {
    slug: "remote-content-writer",
    title: "Remote Content Writer Jobs",
    intent: "content-writing",
    problems: ["AI competition", "portfolio"],
    ai_subqueries: [
      "Do companies still hire content writers in the AI era?",
      "What niches pay best for writing?",
      "How to build a writing portfolio?",
      "SEO vs copywriting remote roles",
      "How to get clients as a remote writer"
    ],
    modifiers: ["seo", "copywriting"],
    description: "Content writing roles across blogs, marketing, and documentation.",
    faq: ["Do I need SEO knowledge to be a writer?"],
    related_keywords: ["remote-marketing-jobs"],
    related_categories: ["marketing"]
  },
  {
    slug: "remote-sales-jobs",
    title: "Remote Sales Jobs",
    intent: "sales",
    problems: ["closing deals remotely", "commission models"],
    ai_subqueries: [
      "Are remote sales jobs high paying?",
      "Which companies hire remote SDRs?",
      "Is sales suitable for beginners?",
      "How does remote sales compensation work?",
      "What tools are used by SDRs?"
    ],
    modifiers: ["sdr", "bdr"],
    description: "Sales roles including SDR, BDR, and account management.",
    faq: ["Is SDR work stressful?"],
    related_keywords: ["remote-customer-support"],
    related_categories: ["sales"]
  },
  {
    slug: "remote-social-media-manager",
    title: "Remote Social Media Manager Jobs",
    intent: "social-media",
    problems: ["algorithms change", "content demand"],
    ai_subqueries: [
      "How do you become a social media manager remotely?",
      "What platforms do SMMs focus on?",
      "What tools do social media managers use?",
      "Is social media management beginner-friendly?",
      "Do social media managers need design skills?"
    ],
    modifiers: ["content", "tiktok", "instagram"],
    description: "Roles managing social platforms, scheduling, and analytics.",
    faq: ["Do SMMs need SEO knowledge?"],
    related_keywords: ["remote-marketing-jobs"],
    related_categories: ["marketing"]
  },
  {
    slug: "remote-ux-ui-designer",
    title: "Remote UX/UI Designer Jobs",
    intent: "design",
    problems: ["portfolio building", "Figma mastery"],
    ai_subqueries: [
      "Is UX design still in demand?",
      "Do employers hire remote designers?",
      "How to build a UX portfolio?",
      "UX vs UI for remote jobs",
      "What tools do remote designers use?"
    ],
    modifiers: ["figma", "ux", "ui"],
    description: "Design roles focused on experience, user flows, and interface design.",
    faq: ["Do designers need coding knowledge?"],
    related_keywords: ["remote-product-designer"],
    related_categories: ["design"]
  },
  {
    slug: "remote-product-designer",
    title: "Remote Product Designer Jobs",
    intent: "design",
    problems: ["cross-functional work", "high expectations"],
    ai_subqueries: [
      "Product design vs UX design differences",
      "Are product designers in demand?",
      "How to transition into product design?",
      "What are product designer responsibilities?",
      "What companies hire remote product designers?"
    ],
    modifiers: ["figma", "ui", "ux"],
    description: "Product design roles combining UX, UI, research, and strategy.",
    faq: ["Is product design beginner-friendly?"],
    related_keywords: ["remote-ux-ui-designer"],
    related_categories: ["design"]
  }
];

/**
 * Get keyword data by slug
 */
export function getKeywordData(slug: string): Keyword | null {
  return KEYWORDS.find((k) => k.slug === slug) ?? null;
}
