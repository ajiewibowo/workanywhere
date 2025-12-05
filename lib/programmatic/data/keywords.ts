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
 * - getting_started (how to break into this path)
 * - core_skills (skills to focus on)
 * - typical_titles (common job titles)
 * - faq_answers (answer snippets aligned with faq)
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
  getting_started: string[];
  core_skills: string[];
  typical_titles: string[];
  faq_answers: string[];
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
    description:
      "Beginner-friendly remote jobs you can apply for with minimal experience.",
    faq: [
      "How do I qualify for entry-level remote roles?",
      "Are entry-level remote jobs competitive?"
    ],
    related_keywords: ["no-experience-remote-jobs"],
    related_categories: ["general-remote-work"],
    getting_started: [
      "Start with one simple remote-friendly role and focus on learning the basics.",
      "Use a short, clear resume tailored to junior roles.",
      "Apply consistently, even if you feel underqualified.",
      "Highlight reliability, communication, and willingness to learn."
    ],
    core_skills: [
      "Basic written communication",
      "Time management",
      "Task ownership",
      "Digital literacy",
      "Attention to detail"
    ],
    typical_titles: [
      "Entry-Level Assistant",
      "Junior Coordinator",
      "Support Associate",
      "Operations Assistant"
    ],
    faq_answers: [
      "You qualify for entry-level roles by showing basic skills, clear communication, and consistency, even without deep experience.",
      "Entry-level remote jobs are competitive, but candidates who apply regularly and show real effort stand out quickly."
    ]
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
    related_categories: ["general-remote-work"],
    getting_started: [
      "Choose one simple role such as support, data entry, or assisting.",
      "Create a small sample project to prove you can follow instructions.",
      "Use short, targeted applications rather than generic templates."
    ],
    core_skills: [
      "Responsiveness",
      "Basic typing",
      "Following instructions",
      "Professional tone in messages"
    ],
    typical_titles: [
      "Data Entry Assistant",
      "Remote Trainee",
      "Junior Support Assistant",
      "Virtual Assistant (Entry-Level)"
    ],
    faq_answers: [
      "Yes, you can get hired remotely with zero experience if you show you can learn fast and communicate clearly.",
      "A small project or simple portfolio page often helps more than a long CV with no real examples."
    ]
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
    description:
      "Virtual assistant roles handling admin, scheduling, and support tasks.",
    faq: ["How do I start as a virtual assistant?"],
    related_keywords: ["remote-administrative-assistant"],
    related_categories: ["operations"],
    getting_started: [
      "Start by mastering calendars, email, and basic documentation tools.",
      "Offer simple services such as inbox cleanup or meeting scheduling.",
      "Create a one-page portfolio that explains how you keep clients organized."
    ],
    core_skills: [
      "Inbox management",
      "Scheduling and time blocking",
      "Note-taking and documentation",
      "Professional email writing",
      "Light research"
    ],
    typical_titles: [
      "Virtual Assistant",
      "Executive Assistant (Remote)",
      "Operations Assistant",
      "Admin Support Specialist"
    ],
    faq_answers: [
      "You can start as a virtual assistant by learning basic admin tools and offering simple services to small clients or founders.",
      "Clients care more about reliability, response time, and clarity than about degrees or certifications."
    ]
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
    description:
      "Customer support roles handling chat, email, and phone inquiries remotely.",
    faq: ["Do remote support jobs require typing tests?"],
    related_keywords: ["entry-level-remote-jobs"],
    related_categories: ["customer-service"],
    getting_started: [
      "Learn the basics of helpdesk tools and live chat systems.",
      "Practice writing clear, calm responses to common customer issues.",
      "Start with roles that focus on one channel, such as chat or email."
    ],
    core_skills: [
      "Empathy and patience",
      "Ticket handling",
      "Written communication",
      "Basic troubleshooting",
      "Multitasking"
    ],
    typical_titles: [
      "Customer Support Agent",
      "Customer Service Representative",
      "Support Specialist",
      "Live Chat Agent"
    ],
    faq_answers: [
      "Many remote support jobs include typing tests because speed and accuracy strongly affect response time.",
      "Support roles are often beginner-friendly if you can stay calm, follow playbooks, and communicate in a friendly, professional way."
    ]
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
    description:
      "Data entry jobs focused on inputting, organizing, and validating data.",
    faq: ["Do I need fast typing to get data entry jobs?"],
    related_keywords: ["no-experience-remote-jobs"],
    related_categories: ["operations"],
    getting_started: [
      "Improve your typing speed with free typing practice tools.",
      "Learn how to work efficiently with spreadsheets.",
      "Apply only to trusted companies and platforms to avoid scams."
    ],
    core_skills: [
      "Typing speed and accuracy",
      "Spreadsheet basics",
      "Data validation",
      "Attention to detail"
    ],
    typical_titles: [
      "Data Entry Clerk",
      "Data Entry Specialist",
      "Operations Data Assistant",
      "Back Office Assistant"
    ],
    faq_answers: [
      "Typing speed helps you qualify for more data entry roles, but accuracy is usually more important than raw speed.",
      "Data entry can be a solid starting point for beginners who want remote work and are comfortable with repetitive tasks."
    ]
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
    description:
      "Administrative assistant roles focused on supporting operations and scheduling.",
    faq: ["Do I need prior office experience?"],
    related_keywords: ["remote-virtual-assistant"],
    related_categories: ["operations"],
    getting_started: [
      "Learn calendar management and meeting coordination basics.",
      "Practice organizing information in clear documents and spreadsheets.",
      "Start with small teams or startups where scope is narrower."
    ],
    core_skills: [
      "Scheduling and calendar management",
      "Document organization",
      "Internal communication",
      "Basic reporting"
    ],
    typical_titles: [
      "Administrative Assistant",
      "Operations Coordinator",
      "Office Assistant (Remote)",
      "Team Assistant"
    ],
    faq_answers: [
      "Prior office experience helps, but you can compensate with strong organization skills and references from smaller projects.",
      "Admin assistant roles reward people who keep teams on track and communicate clearly, even without big-company backgrounds."
    ]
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
    description:
      "Project management roles for planning, tracking, and delivering work remotely.",
    faq: ["Is PMP required for remote PM roles?"],
    related_keywords: ["remote-product-manager"],
    related_categories: ["management"],
    getting_started: [
      "Start by running small internal projects or side initiatives.",
      "Learn one project framework and apply it consistently.",
      "Practice writing clear status updates and risk summaries."
    ],
    core_skills: [
      "Planning and prioritization",
      "Risk management",
      "Stakeholder communication",
      "Basic Agile or Scrum"
    ],
    typical_titles: [
      "Project Manager",
      "Delivery Manager",
      "Program Coordinator",
      "Implementation Manager"
    ],
    faq_answers: [
      "PMP is not strictly required for most remote PM roles, especially in startups and smaller companies.",
      "What matters most is your ability to move projects forward, communicate clearly, and manage scope and risks."
    ]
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
    description:
      "Product management roles focusing on strategy and delivery of digital products.",
    faq: ["Is product management remote-friendly?"],
    related_keywords: ["remote-project-manager"],
    related_categories: ["management"],
    getting_started: [
      "Learn the basics of product discovery, delivery, and prioritization.",
      "Write simple product requirement documents for small ideas.",
      "Support an existing PM or team to see how decisions are made."
    ],
    core_skills: [
      "Problem framing",
      "Roadmapping",
      "User research",
      "Experiment design",
      "Cross-functional communication"
    ],
    typical_titles: [
      "Product Manager",
      "Associate Product Manager",
      "Product Owner",
      "Product Strategist"
    ],
    faq_answers: [
      "Product management is remote-friendly, especially in SaaS and tech companies that already work asynchronously.",
      "Transitioning into PM is easier if you already have experience in engineering, design, operations, or analytics."
    ]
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
    description:
      "Frontend development roles using React, TypeScript, and modern frameworks.",
    faq: ["Is React required for frontend remote jobs?"],
    related_keywords: ["remote-react-developer"],
    related_categories: ["software-development"],
    getting_started: [
      "Start by building small components with React and TypeScript.",
      "Clone simple marketing sites to practice layout and responsiveness.",
      "Focus on clean, readable code and clear project structure."
    ],
    core_skills: [
      "JavaScript and TypeScript",
      "React fundamentals",
      "CSS and responsive design",
      "API integration",
      "Basic testing"
    ],
    typical_titles: [
      "Frontend Developer",
      "React Developer",
      "UI Engineer",
      "Web Developer"
    ],
    faq_answers: [
      "React is still a core skill for many remote frontend jobs, especially for modern SaaS companies.",
      "A focused portfolio with 3 to 5 clean projects often matters more than long lists of frameworks."
    ]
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
    related_categories: ["software-development"],
    getting_started: [
      "Pick one backend language and stick with it while you learn.",
      "Build small REST or GraphQL APIs connected to a database.",
      "Practice reading logs and debugging issues end to end."
    ],
    core_skills: [
      "Server-side programming",
      "API design",
      "SQL and NoSQL basics",
      "Authentication and security fundamentals",
      "Performance awareness"
    ],
    typical_titles: [
      "Backend Developer",
      "API Engineer",
      "Platform Engineer",
      "Backend Software Engineer"
    ],
    faq_answers: [
      "Node.js can be enough for backend roles if you show strong fundamentals and can design clean APIs.",
      "Backend developers who understand databases, security basics, and observability are in high demand for remote roles."
    ]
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
    related_categories: ["software-development"],
    getting_started: [
      "Pick a single fullstack stack, such as React plus Node.js.",
      "Build small end-to-end apps that handle real user flows.",
      "Deploy your projects so you understand production basics."
    ],
    core_skills: [
      "React or similar frontend framework",
      "Node.js or another backend runtime",
      "Databases and ORMs",
      "API design",
      "Basic DevOps and deployment"
    ],
    typical_titles: [
      "Fullstack Developer",
      "Software Engineer",
      "Product Engineer",
      "Web Engineer"
    ],
    faq_answers: [
      "Backend experience is helpful for fullstack jobs, but you can grow into it from a frontend-heavy background.",
      "Fullstack roles are valuable for smaller teams that need engineers who can ship complete features by themselves."
    ]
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
    description:
      "General software engineering positions across multiple stacks.",
    faq: ["Is global remote hiring competitive?"],
    related_keywords: ["remote-frontend-developer", "remote-backend-developer"],
    related_categories: ["software-development"],
    getting_started: [
      "Strengthen core programming fundamentals and data structures.",
      "Build a few real projects that show how you structure code.",
      "Practice remote interview formats, including live coding and system design."
    ],
    core_skills: [
      "Programming fundamentals",
      "Data structures and algorithms",
      "System design basics",
      "Version control",
      "Debugging and observability"
    ],
    typical_titles: [
      "Software Engineer",
      "Backend Engineer",
      "Fullstack Engineer",
      "Platform Engineer"
    ],
    faq_answers: [
      "Global remote hiring is competitive, but strong fundamentals and a few solid projects can still stand out.",
      "Many remote SWE roles value clarity, communication, and ownership just as much as pure coding skill."
    ]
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
    description:
      "Python engineering roles for APIs, automation, and ML.",
    faq: ["Is Django enough for Python jobs?"],
    related_keywords: ["remote-software-engineer"],
    related_categories: ["software-development"],
    getting_started: [
      "Start by writing small scripts to automate repetitive tasks.",
      "Learn one framework deeply, such as Django or FastAPI.",
      "Build an API project that reads and writes from a real database."
    ],
    core_skills: [
      "Python programming",
      "Web frameworks (Django or FastAPI)",
      "REST API design",
      "Scripting and automation",
      "Basic cloud and deployment"
    ],
    typical_titles: [
      "Python Developer",
      "Backend Engineer (Python)",
      "Automation Engineer",
      "API Engineer"
    ],
    faq_answers: [
      "Django can be enough for many Python jobs, especially in web and API-heavy environments.",
      "Python developers who blend web, automation, and data skills are especially valuable for remote-first teams."
    ]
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
    description:
      "Frontend React development roles for modern web applications.",
    faq: ["Is React oversaturated?"],
    related_keywords: ["remote-frontend-developer"],
    related_categories: ["software-development"],
    getting_started: [
      "Focus on core React concepts, such as hooks and state management.",
      "Learn Next.js for production-ready React apps.",
      "Build a small portfolio of interfaces that feel fast and polished."
    ],
    core_skills: [
      "React fundamentals",
      "Next.js routing and data fetching",
      "TypeScript for React",
      "Component composition",
      "Performance basics"
    ],
    typical_titles: [
      "React Developer",
      "Frontend Engineer",
      "UI Engineer",
      "Web Frontend Developer"
    ],
    faq_answers: [
      "React remains one of the most in-demand skills for frontend roles, even with new frameworks appearing.",
      "Developers who combine React with TypeScript and Next.js usually have stronger remote opportunities."
    ]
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
    description:
      "Marketing roles including SEO, content, paid ads, and growth strategy.",
    faq: ["Is marketing a good remote-friendly field?"],
    related_keywords: ["remote-content-writer"],
    related_categories: ["marketing"],
    getting_started: [
      "Pick one focus area such as content, SEO, or paid acquisition.",
      "Run small experiments and track simple metrics like clicks or signups.",
      "Document your learnings in short case studies or portfolio pages."
    ],
    core_skills: [
      "Content strategy",
      "Basic analytics",
      "SEO fundamentals",
      "Messaging and positioning",
      "Campaign execution"
    ],
    typical_titles: [
      "Marketing Specialist",
      "Growth Marketer",
      "Digital Marketing Associate",
      "Content Marketer"
    ],
    faq_answers: [
      "Marketing is remote-friendly because many channels and tools are fully online.",
      "Degrees help less than real campaigns, measurable results, and clear case studies."
    ]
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
    description:
      "Content writing roles across blogs, marketing, and documentation.",
    faq: ["Do I need SEO knowledge to be a writer?"],
    related_keywords: ["remote-marketing-jobs"],
    related_categories: ["marketing"],
    getting_started: [
      "Write short articles regularly in one niche you understand well.",
      "Create a portfolio with your best 5 to 10 samples.",
      "Experiment with both long-form content and concise copy."
    ],
    core_skills: [
      "Clear writing",
      "Editing and revision",
      "SEO basics",
      "Research",
      "Tone adaptation"
    ],
    typical_titles: [
      "Content Writer",
      "Copywriter",
      "Content Specialist",
      "Blog Writer"
    ],
    faq_answers: [
      "SEO knowledge is not strictly required, but it helps content get discovered and makes you more valuable.",
      "Companies still hire human writers for voice, nuance, and expertise that generic AI output cannot match."
    ]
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
    description:
      "Sales roles including SDR, BDR, and account management.",
    faq: ["Is SDR work stressful?"],
    related_keywords: ["remote-customer-support"],
    related_categories: ["sales"],
    getting_started: [
      "Learn the basics of outbound and inbound sales workflows.",
      "Practice short, clear outreach messages and discovery questions.",
      "Start in SDR or BDR roles to build pipeline experience."
    ],
    core_skills: [
      "Prospecting",
      "Cold outreach",
      "CRM usage",
      "Objection handling",
      "Follow-up discipline"
    ],
    typical_titles: [
      "Sales Development Representative (SDR)",
      "Business Development Representative (BDR)",
      "Inside Sales Associate",
      "Account Executive (Junior)"
    ],
    faq_answers: [
      "SDR work can be stressful because it is metrics-driven, but it can also open doors to higher-paying sales roles.",
      "People who are resilient, curious, and consistent often grow very quickly in remote sales careers."
    ]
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
    description:
      "Roles managing social platforms, scheduling, and analytics.",
    faq: ["Do SMMs need SEO knowledge?"],
    related_keywords: ["remote-marketing-jobs"],
    related_categories: ["marketing"],
    getting_started: [
      "Choose one or two platforms and study their formats deeply.",
      "Run your own small content experiments and track basic metrics.",
      "Build simple content calendars and show you can deliver consistently."
    ],
    core_skills: [
      "Content planning",
      "Short-form copywriting",
      "Analytics reading",
      "Basic visual design",
      "Community engagement"
    ],
    typical_titles: [
      "Social Media Manager",
      "Social Media Specialist",
      "Community Manager",
      "Content Manager"
    ],
    faq_answers: [
      "SEO knowledge is helpful but not mandatory; understanding how algorithms surface content is more critical.",
      "Strong SMMs combine creative ideas with consistent posting and data-driven iteration."
    ]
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
    description:
      "Design roles focused on experience, user flows, and interface design.",
    faq: ["Do designers need coding knowledge?"],
    related_keywords: ["remote-product-designer"],
    related_categories: ["design"],
    getting_started: [
      "Study user flows and redesign small parts of existing products.",
      "Create 3 to 5 case studies that show your process from research to final UI.",
      "Leverage Figma daily to build comfort with real design workflows."
    ],
    core_skills: [
      "User flows and journeys",
      "Wireframing",
      "High-fidelity UI",
      "Interaction design",
      "Design systems basics"
    ],
    typical_titles: [
      "UX Designer",
      "UI Designer",
      "Product Designer (UX/UI)",
      "Interaction Designer"
    ],
    faq_answers: [
      "Designers do not need to code to be effective, but understanding how interfaces are implemented helps collaboration.",
      "Remote UX and UI roles are in demand, but portfolios with clear stories matter more than visual polish alone."
    ]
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
    description:
      "Product design roles combining UX, UI, research, and strategy.",
    faq: ["Is product design beginner-friendly?"],
    related_keywords: ["remote-ux-ui-designer"],
    related_categories: ["design"],
    getting_started: [
      "Learn how product designers work across research, UX, UI, and strategy.",
      "Take on small product problems and design solutions end to end.",
      "Practice presenting your work in a structured, narrative way."
    ],
    core_skills: [
      "Problem discovery",
      "User research synthesis",
      "Interaction and visual design",
      "Product thinking",
      "Collaboration with PM and engineering"
    ],
    typical_titles: [
      "Product Designer",
      "Senior Product Designer",
      "Design Generalist",
      "UX/UI Product Designer"
    ],
    faq_answers: [
      "Product design is not beginner-friendly in most companies, but you can grow into it from UX, UI, or front-of-house roles.",
      "Product designers who align with business goals and user outcomes are highly valued in remote-first product teams."
    ]
  }
];

/**
 * Get keyword data by slug
 */
export function getKeywordData(slug: string): Keyword | null {
  return KEYWORDS.find((k) => k.slug === slug) ?? null;
}
