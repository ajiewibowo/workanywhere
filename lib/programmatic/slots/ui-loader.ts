// lib/programmatic/slots/ui-loader.ts

import { cache } from "react";
// TEMPORARY: disable DB load to remove Phase31 errors
// import { loadRoleSlotsFromDB } from "./persistence";
import { generateRoleSlots } from "./generate-role-slots";
import type { RoleSlotPayload } from "./types";

export const getRoleSlots = cache(async function getRoleSlotsCached(slug: string): Promise<RoleSlotPayload> {
  // TEMPORARY: disable DB load to remove Phase31 errors
  // const dbSlots = await loadRoleSlotsFromDB(slug);
  // if (dbSlots) return dbSlots;

  // Always generate fresh slots for now
  const slots = await generateRoleSlots(slug, {
    debug: false,
  });

  return slots;
});
