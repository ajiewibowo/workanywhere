export interface TierSCategoryConfig {
  slug: string;
  title: string;
  intent: string;
  shortIntro: string;
  longIntro?: string[];
}

export const TIER_S_CATEGORY_MAP: TierSCategoryConfig[] = [
  {
    slug: "customer-support",
    title: "Remote Customer Support Jobs",
    intent: "Find remote customer service and customer support jobs hiring worldwide.",
    shortIntro:
      "Browse the latest remote customer support and service roles from global companies.",
    longIntro: [
      "Remote customer support roles are in high demand as global companies expand distributed teams across time zones. These roles require excellent communication skills, problem-solving abilities, and a strong customer-first mindset across live chat, email, and phone channels.",
      "Many fast-growing SaaS companies, marketplaces, and subscription businesses actively hire remote customer support talent worldwide. Whether you're experienced or just starting out, remote customer support jobs offer one of the most accessible entry points into remote work, with clear paths into customer success and operations roles.",
    ],
  },
  {
    slug: "software-engineering",
    title: "Remote Software Engineering Jobs",
    intent:
      "Find fully remote software developer and engineering roles across all tech stacks.",
    shortIntro:
      "Explore remote software engineering jobs including frontend, backend, and full-stack roles.",
    longIntro: [
      "Remote software engineering jobs are among the most competitive and well-paid opportunities in the global job market. Companies worldwide hire remote developers across frontend, backend, full-stack, and platform engineering to build scalable products and distributed systems.",
      "Leading startups and enterprise technology companies rely on remote engineering teams to accelerate product development. These roles offer strong compensation, clear career growth, and the freedom to work from anywhere while contributing to high-impact products used by millions of people.",
    ],
  },
  {
    slug: "marketing",
    title: "Remote Marketing Jobs",
    intent: "Find remote digital marketing, growth, SEO, and PPC roles.",
    shortIntro:
      "Discover remote marketing jobs across content, growth, SEO, paid media, and more.",
    longIntro: [
      "Remote marketing roles cover content, SEO, performance marketing, lifecycle, and growth. As companies shift budgets to digital channels, distributed marketing teams plan campaigns, ship experiments, and analyze performance without being tied to a single office.",
      "From SaaS and e-commerce to B2B platforms, remote marketers help brands acquire new users, nurture leads, and retain customers. If you enjoy mixing creativity with data, remote marketing jobs provide a flexible path with plenty of room to specialize in content, paid ads, email, or analytics.",
    ],
  },
  {
    slug: "product-manager",
    title: "Remote Product Manager Jobs",
    intent:
      "Find remote product management roles at top tech companies and startups.",
    shortIntro:
      "Explore remote PM jobs focused on strategy, roadmaps, discovery, and product execution.",
    longIntro: [
      "Remote product managers guide product direction, manage roadmaps, and align distributed teams around customer value. PMs work closely with engineering, design, and go-to-market teams to ship features that solve real problems.",
      "As more companies adopt remote-first practices, they look for PMs who can communicate clearly, prioritize well, and keep work moving asynchronously. Remote product management roles combine strategic thinking, collaboration, and execution with the flexibility to work from anywhere.",
    ],
  },
  {
    slug: "virtual-assistant",
    title: "Remote Virtual Assistant Jobs",
    intent:
      "Find remote executive assistant and virtual assistant jobs hiring globally.",
    shortIntro:
      "Browse remote VA and EA roles for scheduling, admin, operations, and support.",
    longIntro: [
      "Remote virtual assistant and executive assistant roles support founders, leaders, and teams across scheduling, inbox management, research, and coordination. These roles help businesses stay organized and responsive across time zones.",
      "Growing startups, agencies, and online businesses increasingly rely on remote assistants to handle day-to-day operations. If you're detail-oriented, proactive, and comfortable with tools like Google Workspace, Slack, and project management platforms, remote VA and EA roles can be a strong entry into online work.",
    ],
  },
  {
    slug: "sales",
    title: "Remote Sales Jobs",
    intent: "Find remote sales, SDR, and account executive jobs.",
    shortIntro:
      "Explore remote sales jobs including SDR, BDR, AE, and account management roles.",
    longIntro: [
      "Remote sales roles focus on building pipeline, running demos, and closing deals through calls, video meetings, and async communication. Modern sales teams operate globally, so many SDR, BDR, and Account Executive roles are fully remote.",
      "SaaS, fintech, and B2B companies often hire remote sales teams to reach customers in new regions. These roles are ideal if you're motivated by targets, comfortable talking to customers, and excited by performance-based compensation and commission structures.",
    ],
  },
  {
    slug: "data",
    title: "Remote Data Jobs",
    intent:
      "Find remote data analyst, data scientist, and data engineer jobs.",
    shortIntro:
      "Browse remote data jobs across analytics, science, machine learning, and engineering.",
    longIntro: [
      "Remote data roles include analysts, scientists, and engineers who turn raw data into insights and systems. These roles involve building dashboards, running experiments, and working with stakeholders to answer business questions.",
      "Analytics-driven companies, AI startups, and high-growth products depend on strong data teams that don't need to sit in one office. If you enjoy SQL, Python, dashboards, and problem-solving, remote data jobs provide deep impact and strong long-term career growth.",
    ],
  },
  {
    slug: "design",
    title: "Remote Design Jobs",
    intent: "Find remote UI/UX, product, and graphic design jobs.",
    shortIntro:
      "Explore remote design roles including UX/UI, product design, and visual design.",
    longIntro: [
      "Remote design roles are ideal for creatives who enjoy crafting user interfaces, user journeys, and visual systems. Designers collaborate with product and engineering teams to ship experiences that feel intuitive and polished.",
      "Thanks to tools like Figma and modern design workflows, many companies are comfortable hiring fully remote designers. If you have a strong portfolio and enjoy prototyping, visual design, and UX research, remote design roles give you the freedom to work from anywhere while shaping real products.",
    ],
  },
  {
    slug: "content-writing",
    title: "Remote Content Writing Jobs",
    intent: "Find remote content writer and copywriting positions.",
    shortIntro:
      "Discover remote writing jobs in content creation, blogging, copywriting, and editing.",
    longIntro: [
      "Remote content writing roles power blogs, documentation, landing pages, newsletters, and educational resources across industries. Writers help brands communicate clearly, rank for important search terms, and educate their audiences.",
      "From SaaS and fintech to education and media, companies increasingly hire remote writers to support content marketing and product growth. If you enjoy research, storytelling, and editing, remote writing jobs can be a flexible way to build a long-term online career.",
    ],
  },
  {
    slug: "project-management",
    title: "Remote Project Management Jobs",
    intent: "Find remote project manager and operations roles.",
    shortIntro:
      "Browse remote PM and ops jobs focused on delivery, coordination, and execution.",
    longIntro: [
      "Remote project management roles coordinate timelines, deliverables, and communication across distributed teams. PMs keep projects on track by aligning stakeholders, managing risks, and maintaining clear visibility into progress.",
      "As organizations scale their remote operations, they look for project managers who can run complex initiatives without constant meetings. If you're organized, proactive, and comfortable with planning tools, remote project management roles provide stable, impactful work with strong leadership opportunities.",
    ],
  },
];

export function getTierSCategoryConfig(slug: string): TierSCategoryConfig | null {
  return TIER_S_CATEGORY_MAP.find((c) => c.slug === slug) ?? null;
}
