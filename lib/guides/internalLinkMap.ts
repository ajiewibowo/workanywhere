// lib/guides/internalLinkMap.ts

export type InternalLinkEntry = {
  phrase: string;
  slug: string;
  variants?: string[];
};

export const INTERNAL_LINK_MAP: InternalLinkEntry[] = [
  // =========================
  // ASYNC WORK & COMMUNICATION
  // =========================
  {
    phrase: "async work",
    slug: "async-work-best-practices",
    variants: [
      "asynchronous work",
      "async workflows",
      "async-first teams",
      "async first culture",
      "async by default",
      "default to async",
      "async collaboration",
    ],
  },
  {
    phrase: "async communication",
    slug: "async-work-best-practices",
    variants: [
      "asynchronous communication",
      "async updates",
      "async messages",
      "async check-ins",
      "reply when convenient",
      "message driven work",
    ],
  },
  {
    phrase: "async-first",
    slug: "async-work-best-practices",
    variants: [
      "async-first culture",
      "default to async",
      "async by default",
      "async mindset",
    ],
  },
  {
    phrase: "decision logs",
    slug: "async-work-best-practices",
    variants: [
      "decision record",
      "documented decisions",
      "decision history",
      "decision doc",
      "decision log template",
    ],
  },

  // =========================
  // DOCUMENTATION & STATUS UPDATES
  // =========================
  {
    phrase: "documentation",
    slug: "async-work-best-practices",
    variants: [
      "document everything",
      "write things down",
      "written documentation",
      "single source of truth",
      "documentation culture",
      "docs not meetings",
    ],
  },
  {
    phrase: "status updates",
    slug: "async-work-best-practices",
    variants: [
      "daily updates",
      "weekly updates",
      "async status updates",
      "standup updates",
      "status report",
      "structured updates",
    ],
  },
  {
    phrase: "meeting notes",
    slug: "async-work-best-practices",
    variants: [
      "meeting minutes",
      "notes from the call",
      "document decisions from meetings",
      "write up the meeting",
    ],
  },

  // =========================
  // TIME ZONES & DISTRIBUTED TEAMS
  // =========================
  {
    phrase: "time zone overlap",
    slug: "time-zone-overlap-strategies",
    variants: [
      "working across time zones",
      "timezone differences",
      "timezone mismatch",
      "overlapping hours",
      "global time zones",
      "distributed time zones",
    ],
  },
  {
    phrase: "time zones",
    slug: "time-zone-overlap-strategies",
    variants: [
      "across time zones",
      "multiple time zones",
      "different time zones",
      "timezone constraints",
    ],
  },
  {
    phrase: "working across continents",
    slug: "time-zone-overlap-strategies",
    variants: [
      "across regions",
      "across countries",
      "global collaboration",
      "work globally",
    ],
  },

  // =========================
  // REMOTE TEAMS & MANAGEMENT
  // =========================
  {
    phrase: "remote teams",
    slug: "how-to-become-a-remote-project-manager",
    variants: [
      "distributed teams",
      "global teams",
      "remote-first teams",
      "fully remote teams",
      "hybrid teams",
    ],
  },
  {
    phrase: "managing remote teams",
    slug: "how-to-become-a-remote-project-manager",
    variants: [
      "manage distributed teams",
      "lead remote teams",
      "remote leadership",
      "remote team management",
    ],
  },
  {
    phrase: "remote-first companies",
    slug: "best-countries-digital-nomads",
    variants: [
      "remote first culture",
      "remote-first orgs",
      "remote-first organization",
      "fully remote companies",
    ],
  },
  {
    phrase: "remote team building",
    slug: "best-countries-digital-nomads",
    variants: [
      "virtual team building",
      "remote team activities",
      "online team games",
      "remote icebreakers",
      "virtual socials",
    ],
  },

  // =========================
  // PRODUCTIVITY & FOCUS
  // =========================
  {
    phrase: "remote productivity",
    slug: "remote-productivity-tips",
    variants: [
      "stay productive while working remotely",
      "productivity as a remote worker",
      "working productively from home",
      "boost productivity remotely",
    ],
  },
  {
    phrase: "deep work",
    slug: "remote-productivity-tips",
    variants: [
      "focus time",
      "uninterrupted work",
      "distraction free work",
      "flow state",
      "maker schedule",
    ],
  },
  {
    phrase: "context switching",
    slug: "remote-productivity-tips",
    variants: [
      "switching tasks",
      "task switching",
      "jumping between tasks",
      "too many tabs open",
    ],
  },
  {
    phrase: "work from home setup",
    slug: "remote-productivity-tips",
    variants: [
      "home office setup",
      "home office ideas",
      "desk setup",
      "ergonomic setup",
      "workspace at home",
    ],
  },
  {
    phrase: "productivity tips",
    slug: "productivity-tips-remote-workers",
    variants: [
      "tips to be more productive",
      "work productivity tips",
      "productivity hacks",
      "get more done",
    ],
  },
  {
    phrase: "burnout",
    slug: "remote-productivity-tips",
    variants: [
      "remote work burnout",
      "burned out from remote work",
      "work from home burnout",
      "avoid burnout",
      "signs of burnout",
    ],
  },

  // =========================
  // TOOLS & WORKFLOWS
  // =========================
  {
    phrase: "remote work tools",
    slug: "best-tools-remote-work",
    variants: [
      "tools for remote teams",
      "remote collaboration tools",
      "remote team software",
      "apps for remote work",
    ],
  },
  {
    phrase: "project management tools",
    slug: "best-tools-remote-work",
    variants: [
      "project tools",
      "task management tools",
      "kanban tools",
      "project tracking tools",
    ],
  },

  // =========================
  // JOB SEARCH & CAREER
  // =========================
  {
    phrase: "remote job search",
    slug: "find-remote-jobs-effectively",
    variants: [
      "search for remote jobs",
      "how to find remote jobs",
      "remote job hunting",
      "looking for remote work",
    ],
  },
  {
    phrase: "remote job boards",
    slug: "best-remote-job-boards",
    variants: [
      "sites to find remote jobs",
      "remote job websites",
      "remote job platforms",
      "remote job sites",
    ],
  },
  {
    phrase: "remote careers",
    slug: "best-remote-careers",
    variants: [
      "best careers for remote work",
      "popular remote careers",
      "high paying remote careers",
      "remote friendly careers",
    ],
  },
  {
    phrase: "entry level remote jobs",
    slug: "best-entry-level-remote-jobs",
    variants: [
      "junior remote jobs",
      "no experience remote jobs",
      "beginner remote jobs",
      "first remote job",
    ],
  },
  {
    phrase: "online courses for remote work",
    slug: "best-online-courses-remote-work",
    variants: [
      "courses for remote workers",
      "learn remote work skills",
      "remote skills courses",
      "online training for remote work",
    ],
  },

  // =========================
  // INTERVIEWS & APPLICATIONS
  // =========================
  {
    phrase: "remote interviews",
    slug: "ace-remote-interviews",
    variants: [
      "video interview tips",
      "online interview tips",
      "zoom interview tips",
      "how to ace remote interview",
    ],
  },
  {
    phrase: "remote resume",
    slug: "remote-resume-guide",
    variants: [
      "resume for remote jobs",
      "remote-friendly resume",
      "optimize resume for remote",
      "remote cv",
    ],
  },
  {
    phrase: "remote cover letter",
    slug: "remote-cover-letter-guide",
    variants: [
      "cover letter for remote jobs",
      "remote job cover letter",
      "cover letter remote role",
      "remote application letter",
    ],
  },
  {
    phrase: "remote salary negotiation",
    slug: "remote-salary-negotiation",
    variants: [
      "negotiate remote salary",
      "remote compensation negotiation",
      "discussing salary for remote job",
      "negotiate pay for remote role",
    ],
  },

  // =========================
  // ROLES & JOB-SPECIFIC GUIDES
  // =========================
  {
    phrase: "remote software engineer",
    slug: "how-to-become-a-remote-software-engineer",
    variants: [
      "remote developer career",
      "remote programmer",
      "remote engineering role",
      "becoming a remote engineer",
    ],
  },
  {
    phrase: "remote project manager",
    slug: "how-to-become-a-remote-project-manager",
    variants: [
      "project manager remote",
      "managing projects remotely",
      "remote PM career",
      "remote program manager",
    ],
  },
  {
    phrase: "remote designer",
    slug: "remote-ui-ux-designer-jobs",
    variants: [
      "remote ui designer",
      "remote ux designer",
      "remote product designer",
      "remote design role",
    ],
  },
  {
    phrase: "remote frontend developer",
    slug: "remote-frontend-developer-jobs",
    variants: [
      "frontend engineer remote",
      "front-end developer remote",
      "remote front end",
      "react developer remote",
    ],
  },
  {
    phrase: "remote backend developer",
    slug: "remote-backend-developer-jobs",
    variants: [
      "backend engineer remote",
      "remote server side developer",
      "remote backend engineer",
      "api developer remote",
    ],
  },
  {
    phrase: "remote mobile developer",
    slug: "remote-mobile-developer-jobs",
    variants: [
      "remote ios developer",
      "remote android developer",
      "mobile engineer remote",
      "remote mobile engineering",
    ],
  },

  // =========================
  // LIFESTYLE, VISAS, NOMADS
  // =========================
  {
    phrase: "digital nomads",
    slug: "best-countries-digital-nomads",
    variants: [
      "digital nomad lifestyle",
      "countries for digital nomads",
      "best countries for nomads",
      "nomad friendly countries",
    ],
  },
  {
    phrase: "digital nomad visas",
    slug: "remote-work-visas",
    variants: [
      "nomad visa",
      "visa for remote workers",
      "remote work visas",
      "long stay visa for remote work",
    ],
  },
  {
    phrase: "remote work visas",
    slug: "remote-work-visas",
    variants: [
      "visa for remote work",
      "visa for remote workers",
      "digital nomad visas",
      "remote visa options",
    ],
  },
  {
    phrase: "best countries for remote workers",
    slug: "best-countries-digital-nomads",
    variants: [
      "best countries for digital nomads",
      "countries for remote workers",
      "where to live as a digital nomad",
    ],
  },
  {
    phrase: "remote cities",
    slug: "best-countries-digital-nomads",
    variants: [
      "best cities for remote workers",
      "cities for digital nomads",
      "remote friendly cities",
    ],
  },

  // =========================
  // ONBOARDING & CULTURE
  // =========================
  {
    phrase: "remote onboarding",
    slug: "how-to-transition-to-remote-work",
    variants: [
      "onboarding remote employees",
      "remote employee onboarding",
      "virtual onboarding",
      "new hire onboarding remotely",
    ],
  },
  {
    phrase: "remote work culture",
    slug: "best-countries-digital-nomads",
    variants: [
      "remote-first culture",
      "distributed culture",
      "remote team culture",
      "culture in remote companies",
    ],
  },
  {
    phrase: "psychological safety",
    slug: "async-work-best-practices",
    variants: [
      "safe to speak up",
      "speak up culture",
      "safe environment",
      "trust on the team",
    ],
  },
  {
    phrase: "trust building",
    slug: "async-work-best-practices",
    variants: [
      "build trust in remote teams",
      "trust in remote work",
      "trust between teammates",
    ],
  },
];
