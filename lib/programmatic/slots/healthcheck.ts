// lib/programmatic/slots/healthcheck.ts
// Healthcheck untuk QA internal - bukan untuk production

import { loadRoleSlotsFromDB } from "./persistence";
import { getAllRoles } from "@/lib/programmatic/role-factory/RoleFactory";
import type { RoleSlotPayload } from "./types";

export interface SlotHealthCheckResult {
  slug: string;
  hasSlots: boolean;
  isComplete: boolean;
  missingFields: string[];
}

/**
 * Check health untuk satu role
 */
export async function checkRoleSlotHealth(slug: string): Promise<SlotHealthCheckResult> {
  const slots = await loadRoleSlotsFromDB(slug);

  if (!slots) {
    return {
      slug,
      hasSlots: false,
      isComplete: false,
      missingFields: ["all"],
    };
  }

  const slotData = slots as RoleSlotPayload;
  const missingFields: string[] = [];

  // Check required fields
  if (!slotData.overview || slotData.overview.trim().length === 0) {
    missingFields.push("overview");
  }
  if (!slotData.keySkills || slotData.keySkills.length === 0) {
    missingFields.push("keySkills");
  }
  if (!slotData.responsibilities || slotData.responsibilities.length === 0) {
    missingFields.push("responsibilities");
  }
  if (!slotData.marketInsights || slotData.marketInsights.trim().length === 0) {
    missingFields.push("marketInsights");
  }

  return {
    slug,
    hasSlots: true,
    isComplete: missingFields.length === 0,
    missingFields,
  };
}

/**
 * Check health untuk semua roles
 */
export async function checkAllRolesSlotHealth(): Promise<SlotHealthCheckResult[]> {
  const roles = getAllRoles();
  const slugs = roles.map(role => role.slug);

  const results: SlotHealthCheckResult[] = [];

  for (const slug of slugs) {
    try {
      const result = await checkRoleSlotHealth(slug);
      results.push(result);
    } catch (err) {
      console.error("[Phase31][HealthCheck] Error checking:", slug, err);
      results.push({
        slug,
        hasSlots: false,
        isComplete: false,
        missingFields: ["error"],
      });
    }
  }

  return results;
}

/**
 * Generate healthcheck report
 */
export async function generateHealthCheckReport(): Promise<string> {
  const results = await checkAllRolesSlotHealth();

  const total = results.length;
  const withSlots = results.filter(r => r.hasSlots).length;
  const complete = results.filter(r => r.isComplete).length;
  const missing = results.filter(r => !r.hasSlots || !r.isComplete);

  let report = `[Phase31][HealthCheck] Report\n`;
  report += `================================\n`;
  report += `Total roles: ${total}\n`;
  report += `With slots: ${withSlots} (${((withSlots / total) * 100).toFixed(1)}%)\n`;
  report += `Complete: ${complete} (${((complete / total) * 100).toFixed(1)}%)\n`;
  report += `Missing/Incomplete: ${missing.length}\n\n`;

  if (missing.length > 0) {
    report += `Missing/Incomplete roles:\n`;
    for (const result of missing) {
      report += `  - ${result.slug}`;
      if (result.missingFields.length > 0) {
        report += ` (missing: ${result.missingFields.join(", ")})`;
      }
      report += `\n`;
    }
  }

  return report;
}
