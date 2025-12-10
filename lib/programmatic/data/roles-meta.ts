// lib/programmatic/data/roles-meta.ts

import type { RoleMeta } from "@/lib/programmatic/related/types";
import { inferFamilyFromSlug } from "@/lib/programmatic/related/types";

/**
 * Seed meta untuk core roles.
 * Nanti bisa di-extend / di-generate otomatis dari RoleFactory.
 */
export const ROLE_METAS: RoleMeta[] = [
  {
    slug: "software-engineer",
    label: "Software Engineer",
    family: "engineering",
    seniority: "mixed",
    skills: ["backend", "frontend", "fullstack", "systems"],
  },
  {
    slug: "backend-developer",
    label: "Backend Developer",
    family: "engineering",
    seniority: "mixed",
    skills: ["backend", "apis", "databases"],
  },
  {
    slug: "frontend-developer",
    label: "Frontend Developer",
    family: "engineering",
    seniority: "mixed",
    skills: ["frontend", "react", "ui"],
  },
  {
    slug: "fullstack-developer",
    label: "Full Stack Developer",
    family: "engineering",
    seniority: "mixed",
    skills: ["backend", "frontend", "fullstack"],
  },
  {
    slug: "product-manager",
    label: "Product Manager",
    family: "product",
    seniority: "mixed",
    skills: ["product", "roadmap", "stakeholders"],
  },
  {
    slug: "project-manager",
    label: "Project Manager",
    family: "product",
    seniority: "mixed",
    skills: ["project", "delivery", "planning"],
  },
  {
    slug: "data-analyst",
    label: "Data Analyst",
    family: "data",
    seniority: "mixed",
    skills: ["sql", "analytics", "dashboards"],
  },
  {
    slug: "ui-ux-designer",
    label: "UI/UX Designer",
    family: "design",
    seniority: "mixed",
    skills: ["ux", "ui", "research"],
  },
];

/**
 * Future-proof helper: kalau mau bangun dari RoleFactory,
 * bisa ada satu tempat ini sebagai "canonical list".
 */
export function getAllRoleMetas(): RoleMeta[] {
  return ROLE_METAS.map((meta) => {
    // jaga2 kalau family belum di-set
    if (!meta.family) {
      return {
        ...meta,
        family: inferFamilyFromSlug(meta.slug),
      };
    }
    return meta;
  });
}

/**
 * Helper untuk ambil meta satu slug.
 */
export function getRoleMeta(slug: string): RoleMeta | undefined {
  const all = getAllRoleMetas();
  return all.find((m) => m.slug === slug);
}
