// lib/programmatic/slots/loadRoleSlots.ts

import { loadRoleSlotsFromDB } from "./persistence";
import { normalizeSlots } from "./slot-normalizer";
import type { RoleSlotPayload } from "./types";

/**
 * Load role slots from DB and return normalized structure for UI rendering.
 * This is the ONLY function that should be called from page.tsx.
 * 
 * Returns null if slots not found in DB.
 */
export async function loadRoleSlots(slug: string): Promise<RoleSlotPayload | null> {
  // Load from DB (prewarmed slots)
  const dbSlots = await loadRoleSlotsFromDB(slug);
  
  if (!dbSlots) {
    return null;
  }

  // Normalize to ensure all fields are properly typed and safe for rendering
  const normalized = normalizeSlots(dbSlots);
  
  return normalized;
}
