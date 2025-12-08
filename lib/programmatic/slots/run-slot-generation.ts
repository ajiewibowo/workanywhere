// lib/programmatic/slots/run-slot-generation.ts

import { generateRoleSlots } from "./generate-role-slots";
import { saveRoleSlotsToDB } from "./persistence";

export async function runSlotGenerationForRole(slug: string) {
  const slots = await generateRoleSlots(slug);

  await saveRoleSlotsToDB(slug, slots);

  console.log("[Phase31] Stored slot JSON for:", slug);
}
