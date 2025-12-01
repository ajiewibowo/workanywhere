/**
 * Internal Link Types (Phase 3C - Sandbox)
 * 
 * Types for semantic internal linking between landing pages.
 * These types represent structured, explainable link suggestions.
 */

export type LandingLinkKind =
  | "parent"
  | "child"
  | "sibling"
  | "related"
  | "role";

export interface LandingLinkTarget {
  slug: string;              // landing slug or role slug
  title?: string;            // landing title if available
  kind: LandingLinkKind;
  reason?: string;           // human-readable explanation e.g. "same type=role, overlapping skills"
}

export interface LandingInternalLinks {
  slug: string;
  parents: LandingLinkTarget[];
  children: LandingLinkTarget[];
  siblings: LandingLinkTarget[];
  related: LandingLinkTarget[];
  roles: LandingLinkTarget[];
  all: LandingLinkTarget[];  // flattened, de-duplicated
}

