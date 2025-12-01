"use server";

import { generateCentroidForRole } from "@/lib/sandbox/programmatic/centroid-generator";
import type { ProgrammaticRoleSlug } from "@/lib/programmatic/types";

/**
 * Server action to recompute centroid for a role
 */
export async function recomputeCentroidAction(roleSlug: ProgrammaticRoleSlug) {
  try {
    const result = await generateCentroidForRole(roleSlug);
    return result;
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    console.error(`[recomputeCentroidAction] Error recomputing centroid for ${roleSlug}:`, error);
    return {
      success: false,
      roleSlug,
      error: errorMessage,
    };
  }
}

