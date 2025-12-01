import type { ProgrammaticSection } from "../types";
import { slugify } from "../helpers/stringHelpers";

/**
 * Mock content sections untuk berbagai role
 * Di production, ini bisa diganti dengan query ke database atau CMS
 */

const DATA_ENTRY_SECTIONS: ProgrammaticSection[] = [
  {
    id: "responsibilities",
    title: "Key Responsibilities",
    items: [
      "Accurately input data into databases and spreadsheets",
      "Verify and correct data entries for completeness and accuracy",
      "Maintain organized records and files",
      "Process forms, documents, and information requests",
      "Perform regular data quality checks and updates",
      "Handle confidential information with discretion",
    ],
  },
  {
    id: "key-skills",
    title: "Key Skills",
    items: [
      "Proficiency in data entry software and Microsoft Office",
      "High typing speed and accuracy",
      "Strong attention to detail",
      "Basic understanding of data management principles",
      "Time management and organizational skills",
      "Ability to work independently with minimal supervision",
    ],
  },
  {
    id: "ideal-candidate",
    title: "Ideal Candidate",
    items: [
      "Entry-level professionals seeking remote work opportunities",
      "Individuals with strong focus and concentration abilities",
      "Self-motivated workers comfortable with repetitive tasks",
      "Candidates with reliable internet connection and home office setup",
      "Those looking for flexible scheduling options",
    ],
  },
];

const VIRTUAL_ASSISTANT_SECTIONS: ProgrammaticSection[] = [
  {
    id: "responsibilities",
    title: "Key Responsibilities",
    items: [
      "Manage email correspondence and calendar scheduling",
      "Handle administrative tasks and document preparation",
      "Coordinate meetings and travel arrangements",
      "Perform research and data compilation",
      "Assist with social media management and content creation",
      "Provide customer support and communication handling",
    ],
  },
  {
    id: "key-skills",
    title: "Key Skills",
    items: [
      "Excellent written and verbal communication skills",
      "Proficiency in office software and productivity tools",
      "Strong organizational and multitasking abilities",
      "Experience with CRM systems and project management tools",
      "Ability to maintain confidentiality and professionalism",
      "Adaptability to different industries and work styles",
    ],
  },
  {
    id: "ideal-candidate",
    title: "Ideal Candidate",
    items: [
      "Mid-level professionals with administrative experience",
      "Self-starters who can work independently",
      "Individuals with strong problem-solving skills",
      "Candidates comfortable with various communication platforms",
      "Those seeking diverse work experiences across multiple clients",
    ],
  },
];

const CUSTOMER_SUPPORT_SECTIONS: ProgrammaticSection[] = [
  {
    id: "responsibilities",
    title: "Key Responsibilities",
    items: [
      "Respond to customer inquiries via email, chat, or phone",
      "Resolve customer issues and complaints effectively",
      "Document customer interactions and maintain support tickets",
      "Escalate complex issues to appropriate departments",
      "Provide product information and troubleshooting assistance",
      "Maintain customer satisfaction and service quality standards",
    ],
  },
  {
    id: "key-skills",
    title: "Key Skills",
    items: [
      "Strong communication and interpersonal skills",
      "Patience and empathy when dealing with customers",
      "Problem-solving and conflict resolution abilities",
      "Familiarity with support ticketing systems",
      "Ability to work in fast-paced environments",
      "Technical knowledge relevant to the product or service",
    ],
  },
  {
    id: "ideal-candidate",
    title: "Ideal Candidate",
    items: [
      "Entry to mid-level professionals with customer service experience",
      "Individuals with natural empathy and communication skills",
      "Candidates comfortable with various communication channels",
      "Those who thrive in helping others solve problems",
      "Professionals seeking flexible remote work arrangements",
    ],
  },
];

const SOFTWARE_ENGINEER_SECTIONS: ProgrammaticSection[] = [
  {
    id: "responsibilities",
    title: "Key Responsibilities",
    items: [
      "Design, develop, and maintain software applications and systems",
      "Write clean, efficient, and well-documented code",
      "Collaborate with cross-functional teams in an async remote environment",
      "Participate in code reviews and technical discussions",
      "Debug and troubleshoot issues across different environments",
      "Contribute to architecture decisions and technical planning",
    ],
  },
  {
    id: "key-skills",
    title: "Key Skills",
    items: [
      "Proficiency in one or more programming languages",
      "Experience with version control systems and collaborative workflows",
      "Understanding of software development best practices",
      "Ability to work independently and communicate effectively",
      "Problem-solving and analytical thinking skills",
      "Familiarity with testing, debugging, and deployment processes",
    ],
  },
  {
    id: "ideal-candidate",
    title: "Ideal Candidate",
    items: [
      "Mid to senior-level developers with proven remote work experience",
      "Self-motivated professionals who thrive in distributed teams",
      "Candidates comfortable with async communication and documentation",
      "Developers seeking opportunities to work with global teams",
    ],
  },
];

const PRODUCT_MANAGER_SECTIONS: ProgrammaticSection[] = [
  {
    id: "responsibilities",
    title: "Key Responsibilities",
    items: [
      "Define product vision, strategy, and roadmap",
      "Gather and prioritize requirements from stakeholders",
      "Collaborate with engineering, design, and marketing teams remotely",
      "Conduct user research and analyze market trends",
      "Manage product backlog and sprint planning",
      "Track product metrics and iterate based on data insights",
    ],
  },
  {
    id: "key-skills",
    title: "Key Skills",
    items: [
      "Strong analytical and strategic thinking abilities",
      "Excellent communication and stakeholder management skills",
      "Experience with product discovery and validation techniques",
      "Familiarity with agile methodologies and product tools",
      "Ability to balance user needs with business objectives",
      "Data-driven decision making and metrics analysis",
    ],
  },
  {
    id: "ideal-candidate",
    title: "Ideal Candidate",
    items: [
      "Mid to senior-level product professionals with remote collaboration experience",
      "Strategic thinkers who can translate vision into actionable plans",
      "Candidates comfortable leading cross-functional teams asynchronously",
      "Product managers seeking to build products for global audiences",
    ],
  },
];

const SALES_REPRESENTATIVE_SECTIONS: ProgrammaticSection[] = [
  {
    id: "responsibilities",
    title: "Key Responsibilities",
    items: [
      "Identify and qualify potential leads through various channels",
      "Conduct sales calls and product demonstrations remotely",
      "Build and maintain relationships with prospects and clients",
      "Negotiate contracts and close deals",
      "Maintain accurate records in CRM systems",
      "Collaborate with internal teams to ensure customer success",
    ],
  },
  {
    id: "key-skills",
    title: "Key Skills",
    items: [
      "Strong communication and persuasion abilities",
      "Active listening and relationship-building skills",
      "Resilience and persistence in sales cycles",
      "Familiarity with CRM tools and sales processes",
      "Ability to work independently and meet targets",
      "Time management and organizational skills",
    ],
  },
  {
    id: "ideal-candidate",
    title: "Ideal Candidate",
    items: [
      "Junior to mid-level sales professionals comfortable with remote selling",
      "Self-driven individuals who excel in goal-oriented environments",
      "Candidates with strong communication skills and customer focus",
      "Sales representatives seeking flexible work arrangements and global opportunities",
    ],
  },
];

const MARKETING_SPECIALIST_SECTIONS: ProgrammaticSection[] = [
  {
    id: "responsibilities",
    title: "Key Responsibilities",
    items: [
      "Develop and execute marketing campaigns across digital channels",
      "Create and optimize content for various platforms",
      "Analyze marketing metrics and performance data",
      "Collaborate with design and content teams remotely",
      "Manage social media presence and community engagement",
      "Support lead generation and conversion optimization efforts",
    ],
  },
  {
    id: "key-skills",
    title: "Key Skills",
    items: [
      "Understanding of digital marketing channels and tactics",
      "Analytical skills for measuring campaign performance",
      "Content creation and copywriting abilities",
      "Familiarity with marketing tools and platforms",
      "Creative thinking and problem-solving skills",
      "Ability to work cross-functionally in remote settings",
    ],
  },
  {
    id: "ideal-candidate",
    title: "Ideal Candidate",
    items: [
      "Junior to mid-level marketing professionals with digital marketing experience",
      "Creative individuals who can work independently and collaborate remotely",
      "Candidates comfortable with data analysis and performance optimization",
      "Marketing specialists seeking opportunities to work with diverse global brands",
    ],
  },
];

const SOCIAL_MEDIA_MANAGER_SECTIONS: ProgrammaticSection[] = [
  {
    id: "responsibilities",
    title: "Key Responsibilities",
    items: [
      "Develop and execute social media content calendars",
      "Create engaging content for platforms like Instagram, TikTok, Twitter, and LinkedIn",
      "Monitor and respond to comments and messages across channels",
      "Analyze social media metrics and adjust strategies accordingly",
      "Collaborate with content creators and influencers",
      "Stay updated on social media trends and platform changes",
    ],
  },
  {
    id: "key-skills",
    title: "Key Skills",
    items: [
      "Deep understanding of major social media platforms",
      "Content creation and visual design skills",
      "Strong written communication and copywriting abilities",
      "Familiarity with social media management tools",
      "Analytical mindset for tracking engagement and growth",
      "Ability to adapt quickly to platform algorithm changes",
    ],
  },
  {
    id: "ideal-candidate",
    title: "Ideal Candidate",
    items: [
      "Junior to mid-level professionals passionate about social media and digital culture",
      "Creative individuals who understand platform-specific best practices",
      "Candidates comfortable managing multiple accounts and staying organized",
      "Social media managers seeking flexible remote work with diverse brands",
    ],
  },
];

const COPYWRITER_SECTIONS: ProgrammaticSection[] = [
  {
    id: "responsibilities",
    title: "Key Responsibilities",
    items: [
      "Write compelling copy for websites, landing pages, and marketing materials",
      "Create email campaigns and sales sequences",
      "Develop content for social media and advertising campaigns",
      "Collaborate with marketing and design teams remotely",
      "Edit and proofread content for clarity and brand consistency",
      "Conduct research to understand target audiences and messaging",
    ],
  },
  {
    id: "key-skills",
    title: "Key Skills",
    items: [
      "Exceptional writing and editing abilities",
      "Understanding of conversion-focused copywriting principles",
      "Ability to adapt tone and style for different audiences",
      "Research and analytical skills",
      "Familiarity with SEO and content optimization",
      "Time management and ability to meet deadlines",
    ],
  },
  {
    id: "ideal-candidate",
    title: "Ideal Candidate",
    items: [
      "Junior to mid-level writers with experience in marketing or sales copy",
      "Creative professionals who can write persuasively and clearly",
      "Candidates comfortable working independently and receiving feedback",
      "Copywriters seeking remote opportunities to work with diverse clients and industries",
    ],
  },
];

const CUSTOMER_SUCCESS_MANAGER_SECTIONS: ProgrammaticSection[] = [
  {
    id: "responsibilities",
    title: "Key Responsibilities",
    items: [
      "Onboard new customers and ensure successful product adoption",
      "Build and maintain strong relationships with key accounts",
      "Identify expansion and upsell opportunities",
      "Monitor customer health metrics and proactively address issues",
      "Collaborate with sales, support, and product teams remotely",
      "Gather customer feedback and advocate for product improvements",
    ],
  },
  {
    id: "key-skills",
    title: "Key Skills",
    items: [
      "Strong relationship-building and account management abilities",
      "Excellent communication and presentation skills",
      "Understanding of B2B SaaS business models",
      "Analytical skills for tracking customer health and usage",
      "Problem-solving and conflict resolution capabilities",
      "Ability to work cross-functionally in remote environments",
    ],
  },
  {
    id: "ideal-candidate",
    title: "Ideal Candidate",
    items: [
      "Mid to senior-level professionals with B2B SaaS customer success experience",
      "Relationship-focused individuals who thrive on customer satisfaction",
      "Candidates comfortable managing accounts remotely and building trust virtually",
      "Customer success managers seeking opportunities to work with global SaaS companies",
    ],
  },
];

/**
 * Get content sections untuk role tertentu
 * Returns undefined jika role tidak memiliki content sections
 */
export function getRoleSections(role: string): ProgrammaticSection[] | undefined {
  const normalizedRole = slugify(role);

  switch (normalizedRole) {
    case "data-entry":
      return DATA_ENTRY_SECTIONS;
    case "virtual-assistant":
      return VIRTUAL_ASSISTANT_SECTIONS;
    case "customer-support":
      return CUSTOMER_SUPPORT_SECTIONS;
    case "software-engineer":
      return SOFTWARE_ENGINEER_SECTIONS;
    case "product-manager":
      return PRODUCT_MANAGER_SECTIONS;
    case "sales-representative":
      return SALES_REPRESENTATIVE_SECTIONS;
    case "marketing-specialist":
      return MARKETING_SPECIALIST_SECTIONS;
    case "social-media-manager":
      return SOCIAL_MEDIA_MANAGER_SECTIONS;
    case "copywriter":
      return COPYWRITER_SECTIONS;
    case "customer-success-manager":
      return CUSTOMER_SUCCESS_MANAGER_SECTIONS;
    default:
      return undefined;
  }
}

