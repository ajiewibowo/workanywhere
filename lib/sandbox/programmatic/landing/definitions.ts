/**
 * Landing Definitions (Phase 3A - Sandbox)
 * 
 * Static array of landing page definitions for Phase 3A.
 * In later phases, this can be generated dynamically or loaded from a database.
 */

import type { LandingDefinition } from "./types";

/**
 * Small set of example landing definitions for Phase 3A sandbox
 * Quality over quantity - these serve as the foundation for the skeleton
 */
export const LANDING_DEFINITIONS: LandingDefinition[] = [
  {
    slug: "react-developer",
    type: "role",
    title: "Remote React Developer Jobs",
    description: "Find remote React developer positions at top companies worldwide. Browse opportunities for frontend engineers skilled in React, TypeScript, and modern web development.",
    keywords: [
      "remote react developer",
      "react developer jobs",
      "remote frontend developer",
      "react engineer remote",
      "remote react jobs",
      "react typescript remote",
    ],
    filters: {
      roles: ["frontend developer", "react developer", "frontend engineer"],
      skills: ["react", "typescript", "javascript"],
      levels: ["mid-level", "senior"],
      locations: ["remote", "worldwide"],
    },
    related: {
      pages: ["frontend-developer", "typescript-developer"],
      roles: ["frontend developer", "fullstack developer"],
    },
    ai: {
      mode: "safe", // Placeholder - no AI content in Phase 3A
    },
  },
  {
    slug: "frontend-developer",
    type: "role",
    title: "Remote Frontend Developer Jobs",
    description: "Discover remote frontend developer opportunities. Connect with companies seeking talented frontend engineers for React, Vue, Angular, and other modern frameworks.",
    keywords: [
      "remote frontend developer",
      "frontend developer jobs",
      "remote frontend engineer",
      "frontend developer remote",
      "remote frontend jobs",
    ],
    filters: {
      roles: ["frontend developer", "frontend engineer", "ui developer"],
      skills: ["react", "vue", "angular", "typescript", "javascript"],
      levels: ["junior", "mid-level", "senior"],
      locations: ["remote"],
    },
    related: {
      pages: ["react-developer", "typescript-developer"],
      roles: ["react developer", "ui developer", "fullstack developer"],
    },
    ai: {
      mode: "safe",
    },
  },
  {
    slug: "product-manager-remote",
    type: "role",
    title: "Remote Product Manager Jobs",
    description: "Explore remote product manager positions. Find opportunities to lead product strategy, work with cross-functional teams, and drive product development at innovative companies.",
    keywords: [
      "remote product manager",
      "product manager jobs",
      "remote product owner",
      "product manager remote",
      "remote pm jobs",
      "product strategy remote",
    ],
    filters: {
      roles: ["product manager", "product owner", "senior product manager"],
      skills: ["product management", "agile", "scrum"],
      levels: ["mid-level", "senior"],
      locations: ["remote", "worldwide"],
    },
    related: {
      pages: [],
      roles: ["senior product manager", "product owner"],
    },
    ai: {
      mode: "safe",
    },
  },
];

