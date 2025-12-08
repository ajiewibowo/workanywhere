// lib/programmatic/slots/loadRoleSlots.ts

import { loadRoleSlotsFromDB } from "./persistence";
import { normalizeSlots } from "./slot-normalizer";
import { mapRoleSlots } from "./slot-mapper";
import type { PremiumSlots } from "./slot-mapper";

/**
 * Load role slots from DB and return premium mapped structure for UI rendering.
 * This is the ONLY function that should be called from page.tsx.
 * 
 * Returns null if slots not found in DB.
 */
export async function loadRoleSlots(slug: string): Promise<PremiumSlots | null> {
  // Load from DB (prewarmed slots)
  const dbSlots = await loadRoleSlotsFromDB(slug);
  
  if (!dbSlots) {
    return null;
  }

  // Normalize to ensure all fields are properly typed and safe
  const normalized = normalizeSlots(dbSlots);
  
  // Map to premium format for UI rendering
  const mapped = mapRoleSlots(normalized);
  
  return mapped;
}
