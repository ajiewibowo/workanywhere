import { DefinitionEntry } from "@/data/definitions";

export type DefinitionCategoryId =
  | "core-concepts"
  | "async-docs"
  | "hiring-hr"
  | "ops-security"
  | "culture-collaboration"
  | "other";

export interface DefinitionCategoryMeta {
  id: DefinitionCategoryId;
  label: string;
  description: string;
}

export const DEFINITION_CATEGORIES: DefinitionCategoryMeta[] = [
  {
    id: "core-concepts",
    label: "Core remote work concepts",
    description:
      "Foundational ideas like remote-first, distributed teams, async work, and global hiring.",
  },
  {
    id: "async-docs",
    label: "Async work & documentation",
    description:
      "Async practices, communication patterns, documentation, and knowledge systems.",
  },
  {
    id: "hiring-hr",
    label: "Hiring, HR & people operations",
    description:
      "Hiring pipelines, interviews, onboarding, offboarding, payroll, people ops, and performance.",
  },
  {
    id: "ops-security",
    label: "Operations, IT & security",
    description:
      "Operational processes, IT, security, governance, SLAs, and compliance in remote teams.",
  },
  {
    id: "culture-collaboration",
    label: "Culture, rituals & collaboration",
    description:
      "Culture, rituals, engagement, alignment, meetings, brainstorming, and team dynamics.",
  },
  {
    id: "other",
    label: "Other remote work terms",
    description:
      "Additional concepts that don't neatly fit into a single category.",
  },
];

export function getDefinitionCategoryId(
  def: DefinitionEntry,
): DefinitionCategoryId {
  const slug = def.slug;

  // Async & docs cluster
  if (
    slug.startsWith("async-") ||
    slug.includes("documentation") ||
    slug.includes("design-docs") ||
    slug.includes("knowledge-base") ||
    slug.includes("knowledge-sharing")
  ) {
    return "async-docs";
  }

  // Hiring & HR cluster
  if (
    slug.includes("hiring") ||
    slug.includes("recruitment") ||
    slug.includes("job-interview") ||
    slug.includes("onboarding") ||
    slug.includes("offboarding") ||
    slug.includes("payroll") ||
    slug.includes("compensation") ||
    slug.includes("salary") ||
    slug.includes("people-ops") ||
    slug.includes("performance-reviews") ||
    slug.includes("career") ||
    slug.includes("mentorship") ||
    slug.includes("engagement") ||
    slug.includes("surveys") ||
    slug.includes("recognition") ||
    slug.includes("team-building")
  ) {
    return "hiring-hr";
  }

  // Ops, IT & security
  if (
    slug.includes("access") ||
    slug.includes("asset") ||
    slug.includes("device") ||
    slug.includes("audit") ||
    slug.includes("incident") ||
    slug.includes("security") ||
    slug.includes("zero-trust") ||
    slug.includes("ops") ||
    slug.includes("sla") ||
    slug.includes("governance") ||
    slug.includes("it-operations") ||
    slug.includes("logs") ||
    slug.includes("change-management")
  ) {
    return "ops-security";
  }

  // Culture, rituals & collaboration
  if (
    slug.includes("culture") ||
    slug.includes("rituals") ||
    slug.includes("alignment") ||
    slug.includes("autonomy") ||
    slug.includes("trust-building") ||
    slug.includes("visibility") ||
    slug.includes("team-agreements") ||
    slug.includes("deep-work") ||
    slug.includes("brainstorming") ||
    slug.includes("virtual-meetings") ||
    slug.includes("communication") ||
    slug.includes("async-leadership")
  ) {
    return "culture-collaboration";
  }

  // Core concepts (fallback before "other")
  if (
    slug === "what-is-a-remote-job" ||
    slug === "remote-first" ||
    slug === "remote-friendly-company" ||
    slug === "distributed-team" ||
    slug === "hybrid-work" ||
    slug === "digital-nomad" ||
    slug === "timezone-independent-work" ||
    slug === "global-hiring" ||
    slug === "remote-work-policy" ||
    slug === "remote-operating-model"
  ) {
    return "core-concepts";
  }

  return "other";
}

export function getDefinitionCategoryEmoji(id: DefinitionCategoryId): string {
  switch (id) {
    case "core-concepts":
      return "🌐"; // core remote concepts
    case "async-docs":
      return "⏱️"; // async & docs
    case "hiring-hr":
      return "👥"; // people, hiring, HR
    case "ops-security":
      return "🛡️"; // ops & security
    case "culture-collaboration":
      return "💬"; // culture & collaboration
    case "other":
    default:
      return "📘"; // catch-all
  }
}
