// lib/programmatic/slots/persistence.ts

import { createClient } from "@supabase/supabase-js";
import type { RoleSlotPayload } from "./types";
import { validateSlotJSON } from "./validation";
import { autoFillSlot } from "./recovery";

const TABLE = "role_enriched";
const COLUMN = "slots"; // gunakan kolom JSON, kalau ada

export async function saveRoleSlotsToDB(slug: string, slots: RoleSlotPayload) {
  // Hard fail if SERVICE_ROLE env is missing
  if (!process.env.SUPABASE_SERVICE_ROLE_KEY) {
    throw new Error("Missing SUPABASE_SERVICE_ROLE_KEY");
  }

  // Create supabase client inside the function (never global)
  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  );

  // Before save: validate and auto-fill missing fields
  const repaired = autoFillSlot(slots);
  const valid = validateSlotJSON(repaired);

  if (valid.length) {
    console.warn("[Phase31][WARN] Slot not fully valid but recovered:", valid);
  }

  const payload = {
    slug,
    [COLUMN]: repaired,
    updated_at: new Date().toISOString(),
  };

  const { data, error } = await supabase
    .from(TABLE) // MAKE SURE THIS IS THE SAME TABLE USED BY loadRoleSlotsFromDB()
    .upsert(payload)
    .select()
    .single();

  if (error) {
    console.error("[DB_SAVE_ERROR]", slug, error);
    return null;
  }

  console.log("[DB_SAVE_OK]", slug);
  return data;
}

export async function loadRoleSlotsFromDB(slug: string) {
  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );

  const { data, error } = await supabase
    .from(TABLE) // MUST MATCH saveRoleSlotsToDB()
    .select(COLUMN)
    .eq("slug", slug)
    .maybeSingle();   // ✅ Tidak error kalau 0 rows (return null)

  if (error) {
    console.warn("[loadRoleSlotsFromDB] load error:", error);
    return null; // fallback clean
  }

  return data?.[COLUMN] ?? null;
}
