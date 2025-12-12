// lib/programmatic/data/canonical-roles/families.ts

export type RoleFamilyId =
  | "software-engineering"
  | "data-analytics"
  | "machine-learning"
  | "product"
  | "design"
  | "marketing"
  | "business-operations"
  | "customer-success"
  | "sales"
  | "infrastructure-it";

export type RoleFamily = {
  id: RoleFamilyId;
  label: string;
  description: string;
};

export const ROLE_FAMILIES: RoleFamily[] = [
  {
    id: "software-engineering",
    label: "Software Engineering",
    description:
      "Roles focused on building, maintaining, and scaling software systems and products.",
  },
  {
    id: "data-analytics",
    label: "Data & Analytics",
    description:
      "Roles focused on interpreting data, generating insights, and supporting decisions.",
  },
  {
    id: "machine-learning",
    label: "Machine Learning & AI",
    description:
      "Roles focused on building models, ML systems, and AI-powered products.",
  },
  {
    id: "product",
    label: "Product",
    description:
      "Roles focused on product strategy, discovery, and delivery across teams.",
  },
  {
    id: "design",
    label: "Design",
    description:
      "Roles focused on UX, UI, product design, and customer-facing experiences.",
  },
  {
    id: "marketing",
    label: "Marketing",
    description:
      "Roles focused on growth, content, campaigns, and demand generation.",
  },
  {
    id: "business-operations",
    label: "Business Operations",
    description:
      "Roles focused on execution, coordination, and internal operations.",
  },
  {
    id: "customer-success",
    label: "Customer Success",
    description:
      "Roles focused on onboarding, support, and long-term customer outcomes.",
  },
  {
    id: "sales",
    label: "Sales",
    description:
      "Roles focused on pipeline, deals, and revenue from customers.",
  },
  {
    id: "infrastructure-it",
    label: "Infrastructure & IT",
    description:
      "Roles focused on infra, security, reliability, and internal tooling.",
  },
];

export function getRoleFamilies(): RoleFamily[] {
  return ROLE_FAMILIES;
}

export function findRoleFamily(id: RoleFamilyId): RoleFamily | null {
  return ROLE_FAMILIES.find((f) => f.id === id) ?? null;
}
