// lib/programmatic/slots/generate-role-slots.ts

import type {
  RoleSlotPayload,
  GenerateSlotsOptions,
} from "./types";

import { normalizeSlots } from "./slot-normalizer";

import {
  runPhase26Rewrite,
} from "./wrappers/rewrite-phase26";

import {
  runPhase27Loop,
  setPhase27RoleSlug,
} from "./wrappers/rewrite-loop-phase27";

import {
  runPhase28Enrichment,
} from "./wrappers/enrichment-phase28";

import {
  runPhase29RelatedRoles,
} from "./wrappers/related-roles-phase29";

import {
  runPhase30Governance,
} from "./wrappers/governance-phase30";

import { extractSlotsFromMarkdown } from "./extract-slots";
import { tryCatchPhase } from "./safety";
import { getRoleMetrics } from "../data/role-metrics";
import { ROLE_ALIAS_MAP } from "../roles/role-alias-map";

/**
 * Phase 31 – Slot JSON Engine Migration
 *
 * Skeleton ONLY.
 * Semua logic internal Phase 26–30 belum diimplementasikan.
 * File ini akan diisi step-by-step mengikuti Action Plan.
 */
export async function generateRoleSlots(
  roleSlug: string,
  options: Partial<GenerateSlotsOptions> = {}
): Promise<RoleSlotPayload> {
  const { debug = false } = options;

  // --- PHASE 26 ------------------------------------
  const pass26 = await tryCatchPhase("Phase 26 Rewrite", () => 
    runPhase26Rewrite(roleSlug)
  );

  // --- PHASE 27 ------------------------------------
  // Set roleSlug in context for Phase 27 wrapper
  setPhase27RoleSlug(roleSlug);
  const pass27 = await tryCatchPhase("Phase 27 Loop", () =>
    runPhase27Loop(pass26 ?? "")
  );
  const rewrittenDraft = pass27?.finalDraft ?? pass26 ?? "";

  // --- PHASE 28 ------------------------------------
  const enrichment = await tryCatchPhase("Phase 28 Enrichment", () =>
    runPhase28Enrichment(roleSlug, rewrittenDraft)
  );

  // --- PHASE 29 ------------------------------------
  const relatedRoles = await tryCatchPhase("Phase 29 Related Roles", () =>
    runPhase29RelatedRoles(roleSlug)
  );

  // --- PHASE 30 ------------------------------------
  const governance = await tryCatchPhase("Phase 30 Governance", () =>
    runPhase30Governance(rewrittenDraft)
  );

  // --- SLOT EXTRACTION (STEP 3) ---
  const rawSlots = extractSlotsFromMarkdown(
    governance?.markdown ?? rewrittenDraft,
    {
      facts: enrichment?.facts ?? null,
      skills: enrichment?.skills ?? null,
      signals: enrichment?.signals ?? ""
    },
    relatedRoles ?? []
  );

  if (debug) {
    console.log("[Phase31] Extracted slots for:", roleSlug);
  }

  // --- METRICS INJECTION (STEP 3.5) ---
  const metricsRole = ROLE_ALIAS_MAP[roleSlug] ?? roleSlug;
  const metrics = await getRoleMetrics(metricsRole);
  
  // Inject metrics into rawSlots
  rawSlots.salary = {
    low: metrics.salaryLow,
    median: metrics.salaryMedian,
    high: metrics.salaryHigh,
    currency: "USD",
  };

  // Add quickFacts data (will be mapped in slot-mapper)
  (rawSlots as any).quickFacts = {
    activeRoles: metrics.activeRoles,
    dominantTech: metrics.dominantTech,
    remoteStatus: metrics.remoteStatus,
    seniority: metrics.seniority,
  };

  // Add marketStats data
  (rawSlots as any).marketStats = {
    activeRoles: metrics.activeRoles,
    trendLabel: metrics.trendLabel,
    dominantTech: metrics.dominantTech,
  };

  // Add jobTrends data
  (rawSlots as any).jobTrends = {
    jobsLast30d: metrics.jobsLast30d,
    trendLabel: metrics.trendLabel,
  };

  console.log("[METRICS_INJECT]", roleSlug, metrics);

  // normalize for premium layout
  const slots = normalizeSlots(rawSlots);

  return slots;
}
