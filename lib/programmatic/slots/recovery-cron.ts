// lib/programmatic/slots/recovery-cron.ts

import { loadRoleSlotsFromDB, saveRoleSlotsToDB } from "./persistence";
import { validateSlotJSON } from "./validation";
import { autoFillSlot } from "./recovery";
import { getAllRoles } from "@/lib/programmatic/role-factory/RoleFactory";

export async function repairInvalidSlots() {
  const roles = getAllRoles();
  const slugs = roles.map(role => role.slug);

  console.log("[Phase31][AUTO-REPAIR] Starting repair for", slugs.length, "roles...");

  for (const slug of slugs) {
    try {
      const slot = await loadRoleSlotsFromDB(slug);
      if (!slot) {
        console.log("[Phase31][AUTO-REPAIR] No slot found for:", slug);
        continue;
      }

      const errors = validateSlotJSON(slot);
      if (errors.length) {
        const repaired = autoFillSlot(slot);
        await saveRoleSlotsToDB(slug, repaired);
        console.log("[Phase31][AUTO-REPAIR]", slug, errors);
      }
    } catch (err) {
      console.error("[Phase31][AUTO-REPAIR] Error repairing:", slug, err);
    }
  }

  console.log("[Phase31][AUTO-REPAIR] Repair complete.");
}
