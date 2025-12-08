import { getAllRoles } from "../role-factory/RoleFactory";
import { generateRoleSlots } from "./generate-role-slots";
import { saveRoleSlotsToDB } from "./persistence";

export async function prewarmRole(slug: string) {
  console.log(`[PREWARM] Generating slots for: ${slug}`);

  const slots = await generateRoleSlots(slug);

  // Validate output
  if (!slots) {
    console.error("[PREWARM][ERROR_EMPTY_SLOT]", slug);
    return;
  } else {
    console.log("[PREWARM][SLOTS_READY]", slug);
  }

  // SAVE TO DB
  await saveRoleSlotsToDB(slug, slots);

  console.log("[PREWARM_API] Saved:", slug);
  console.log(`[PREWARM] Done: ${slug}`);
}


export async function prewarmAllRoles() {
  console.log("[PREWARM] Start");

  const roles = await getAllRoles();

  for (const role of roles) {
    try {
      await prewarmRole(role.slug);
      await new Promise((res) => setTimeout(res, 200)); // prevent rate limit
    } catch (err) {
      console.error(`[PREWARM] Error: ${role.slug}`, err);
    }
  }

  console.log("[PREWARM] Finished");
}
