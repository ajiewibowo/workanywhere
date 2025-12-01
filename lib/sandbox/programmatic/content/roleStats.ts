import type { ProgrammaticRoleStats } from "../types";
import { slugify } from "../helpers/stringHelpers";

const ROLE_STATS: Record<string, ProgrammaticRoleStats> = {
  "data-entry": {
    estimatedJobRange: "80–150",
    estimatedJobCount: 120,
    exampleCompanies: ["Deel", "Remote", "Omni", "Belay"],
    typicalSalaryRange: "$8–18/hour (global estimate)",
  },
  "virtual-assistant": {
    estimatedJobRange: "60–120",
    estimatedJobCount: 90,
    exampleCompanies: ["Boldly", "Time etc", "Belay"],
    typicalSalaryRange: "$10–25/hour (global estimate)",
  },
  "customer-support": {
    estimatedJobRange: "100–200",
    estimatedJobCount: 150,
    exampleCompanies: ["SupportYourApp", "Remote", "Deel"],
    typicalSalaryRange: "$10–22/hour (global estimate)",
  },
  "software-engineer": {
    estimatedJobRange: "200–400",
    estimatedJobCount: 300,
    exampleCompanies: ["GitLab", "Automattic", "Zapier", "Buffer"],
    typicalSalaryRange: "$50k–120k/year (very rough global range)",
  },
  "product-manager": {
    estimatedJobRange: "80–180",
    estimatedJobCount: 130,
    exampleCompanies: ["GitLab", "Automattic", "Remote", "Zapier"],
    typicalSalaryRange: "$60k–130k/year (very rough global range)",
  },
  "sales-representative": {
    estimatedJobRange: "150–300",
    estimatedJobCount: 225,
    exampleCompanies: ["Remote", "Deel", "Zapier", "Buffer"],
    typicalSalaryRange: "$30k–70k/year + commission (very rough global range)",
  },
  "marketing-specialist": {
    estimatedJobRange: "120–250",
    estimatedJobCount: 185,
    exampleCompanies: ["Buffer", "Zapier", "Automattic", "Remote"],
    typicalSalaryRange: "$35k–75k/year (very rough global range)",
  },
  "social-media-manager": {
    estimatedJobRange: "100–200",
    estimatedJobCount: 150,
    exampleCompanies: ["Buffer", "Zapier", "Automattic", "Remote"],
    typicalSalaryRange: "$30k–65k/year (very rough global range)",
  },
  "copywriter": {
    estimatedJobRange: "80–160",
    estimatedJobCount: 120,
    exampleCompanies: ["Buffer", "Zapier", "Automattic", "Remote"],
    typicalSalaryRange: "$25k–60k/year (very rough global range)",
  },
  "customer-success-manager": {
    estimatedJobRange: "90–180",
    estimatedJobCount: 135,
    exampleCompanies: ["Zapier", "GitLab", "Automattic", "Remote"],
    typicalSalaryRange: "$45k–90k/year (very rough global range)",
  },
};

export function getRoleStats(role: string): ProgrammaticRoleStats | undefined {
  const key = slugify(role); // "data entry" -> "data-entry"
  return ROLE_STATS[key];
}

