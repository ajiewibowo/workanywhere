/**
 * Internal Link Engine v1 (Phase 3C - Sandbox)
 * 
 * Pure, deterministic functions for computing internal link suggestions
 * between landing pages based on taxonomy and definition relationships.
 * 
 * This engine operates entirely in-memory with no side effects.
 */

import { listLandingPages, getLandingBySlug } from "./loader";
import type { LandingDefinition } from "./types";
import type {
  LandingInternalLinks,
  LandingLinkTarget,
  LandingLinkKind,
} from "./link-types";
import {
  getAllNodes,
  getNodeBySlug,
  getParentNodes,
  getChildNodes,
} from "../semantic/taxonomy";
import type { SemanticNode } from "../semantic/taxonomy";

/**
 * Compute overlap score between two arrays (Jaccard similarity)
 * Returns a value between 0 and 1
 */
function computeOverlapScore(arr1: string[], arr2: string[]): number {
  if (arr1.length === 0 && arr2.length === 0) return 1;
  if (arr1.length === 0 || arr2.length === 0) return 0;

  const set1 = new Set(arr1.map((s) => s.toLowerCase()));
  const set2 = new Set(arr2.map((s) => s.toLowerCase()));

  const intersection = new Set([...set1].filter((x) => set2.has(x)));
  const union = new Set([...set1, ...set2]);

  return intersection.size / union.size;
}

/**
 * Check if two landings have significant filter overlap
 * Used for sibling detection
 */
function hasSignificantOverlap(
  def1: LandingDefinition,
  def2: LandingDefinition
): boolean {
  // Check roles overlap
  const roles1 = def1.filters.roles || [];
  const roles2 = def2.filters.roles || [];
  const rolesOverlap = computeOverlapScore(roles1, roles2);

  // Check skills overlap
  const skills1 = def1.filters.skills || [];
  const skills2 = def2.filters.skills || [];
  const skillsOverlap = computeOverlapScore(skills1, skills2);

  // Consider significant if either roles or skills have >30% overlap
  return rolesOverlap > 0.3 || skillsOverlap > 0.3;
}

/**
 * Try to map a landing definition to a semantic node
 * Returns the node if found, null otherwise
 */
function findSemanticNodeForLanding(
  def: LandingDefinition
): SemanticNode | null {
  // Try direct slug match first
  let node = getNodeBySlug(def.slug);
  if (node) return node;

  // Try matching by type and slug similarity
  // For v1, we'll keep this simple - just check if any node matches
  const allNodes = getAllNodes();
  const matchingNode = allNodes.find(
    (n) =>
      n.type === def.type &&
      (n.slug === def.slug || def.slug.includes(n.slug) || n.slug.includes(def.slug))
  );

  return matchingNode || null;
}

/**
 * Build internal links for a single landing definition
 */
function buildLinksForLanding(
  def: LandingDefinition,
  allLandings: LandingDefinition[]
): LandingInternalLinks {
  const links: LandingInternalLinks = {
    slug: def.slug,
    parents: [],
    children: [],
    siblings: [],
    related: [],
    roles: [],
    all: [],
  };

  // 1. RELATED: From definition.related.pages
  if (def.related.pages && def.related.pages.length > 0) {
    for (const pageSlug of def.related.pages) {
      const targetLanding = getLandingBySlug(pageSlug);
      if (targetLanding) {
        links.related.push({
          slug: pageSlug,
          title: targetLanding.title,
          kind: "related",
          reason: "explicitly declared in related.pages",
        });
      }
    }
  }

  // 2. SIBLINGS: Same type + significant filter overlap
  for (const other of allLandings) {
    if (other.slug === def.slug) continue; // Skip self

    if (
      other.type === def.type &&
      hasSignificantOverlap(def, other)
    ) {
      const rolesOverlap = computeOverlapScore(
        def.filters.roles || [],
        other.filters.roles || []
      );
      const skillsOverlap = computeOverlapScore(
        def.filters.skills || [],
        other.filters.skills || []
      );

      let reason = `same type=${def.type}`;
      if (rolesOverlap > 0.3) {
        reason += `, overlapping roles (${Math.round(rolesOverlap * 100)}%)`;
      }
      if (skillsOverlap > 0.3) {
        reason += `, overlapping skills (${Math.round(skillsOverlap * 100)}%)`;
      }

      links.siblings.push({
        slug: other.slug,
        title: other.title,
        kind: "sibling",
        reason,
      });
    }
  }

  // 3. PARENTS / CHILDREN: From taxonomy nodes (v1: simple mapping)
  const semanticNode = findSemanticNodeForLanding(def);
  if (semanticNode) {
    // Find parent nodes and try to map to landing pages
    const parentNodes = getParentNodes(semanticNode.slug);
    for (const parentNode of parentNodes) {
      // Try to find a landing page that matches this parent node
      const parentLanding = allLandings.find(
        (l) => l.slug === parentNode.slug || l.slug.includes(parentNode.slug)
      );
      if (parentLanding) {
        links.parents.push({
          slug: parentLanding.slug,
          title: parentLanding.title,
          kind: "parent",
          reason: `taxonomy parent: ${parentNode.type} "${parentNode.slug}"`,
        });
      }
    }

    // Find child nodes and try to map to landing pages
    const childNodes = getChildNodes(semanticNode.slug);
    for (const childNode of childNodes) {
      // Try to find a landing page that matches this child node
      const childLanding = allLandings.find(
        (l) => l.slug === childNode.slug || l.slug.includes(childNode.slug)
      );
      if (childLanding) {
        links.children.push({
          slug: childLanding.slug,
          title: childLanding.title,
          kind: "child",
          reason: `taxonomy child: ${childNode.type} "${childNode.slug}"`,
        });
      }
    }
  }

  // TODO: In future phases, we can enhance parent/child detection
  // by analyzing filter hierarchies (e.g., more specific skills → general skills)

  // 4. ROLES: From filters.roles and related.roles
  const roleSlugs = new Set<string>();

  // Add roles from filters
  if (def.filters.roles && def.filters.roles.length > 0) {
    for (const role of def.filters.roles) {
      // Normalize role to slug format
      const roleSlug = role.toLowerCase().replace(/\s+/g, "-");
      roleSlugs.add(roleSlug);
    }
  }

  // Add roles from related.roles
  if (def.related.roles && def.related.roles.length > 0) {
    for (const role of def.related.roles) {
      const roleSlug = role.toLowerCase().replace(/\s+/g, "-");
      roleSlugs.add(roleSlug);
    }
  }

  // Convert role slugs to link targets
  for (const roleSlug of roleSlugs) {
    // Check if there's a landing page for this role
    const roleLanding = allLandings.find(
      (l) => l.slug === roleSlug || l.slug.includes(roleSlug)
    );

    links.roles.push({
      slug: roleSlug,
      title: roleLanding?.title,
      kind: "role",
      reason: roleLanding
        ? `landing page exists for this role`
        : `role mentioned in filters or related`,
    });
  }

  // 5. Build flattened "all" array with deduplication
  const seen = new Set<string>();
  const allTargets: LandingLinkTarget[] = [];

  for (const group of [
    links.parents,
    links.children,
    links.siblings,
    links.related,
    links.roles,
  ]) {
    for (const target of group) {
      // Deduplicate by slug + kind (same slug can appear in different contexts)
      const key = `${target.slug}:${target.kind}`;
      if (!seen.has(key)) {
        seen.add(key);
        allTargets.push(target);
      }
    }
  }

  links.all = allTargets;

  return links;
}

/**
 * Build the complete link graph for all landing pages
 * Returns a Map from slug to LandingInternalLinks
 */
export function buildLandingLinkGraph(): Map<string, LandingInternalLinks> {
  const allLandings = listLandingPages();
  const graph = new Map<string, LandingInternalLinks>();

  for (const landing of allLandings) {
    const links = buildLinksForLanding(landing, allLandings);
    graph.set(landing.slug, links);
  }

  return graph;
}

/**
 * Get internal links for a specific landing page by slug
 * Returns null if landing not found
 */
export function getInternalLinksForLanding(
  slug: string
): LandingInternalLinks | null {
  const landing = getLandingBySlug(slug);
  if (!landing) {
    return null;
  }

  const allLandings = listLandingPages();
  return buildLinksForLanding(landing, allLandings);
}

/**
 * List all landing links (convenience function)
 * Returns array of LandingInternalLinks for all landings
 */
export function listLandingLinks(): LandingInternalLinks[] {
  const graph = buildLandingLinkGraph();
  return Array.from(graph.values());
}

