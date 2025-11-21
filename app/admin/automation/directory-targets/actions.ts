"use server";

import { createServerClient } from "@/lib/supabase/server";

export async function updateDirectory(
  id: string,
  data: {
    listing_check_url?: string | null;
    listing_check_strategy?: "text" | "selector" | null;
    listing_check_selector?: string | null;
    mode?: "auto" | "manual";
  }
) {
  const supabase = createServerClient();

  console.log("[updateDirectory] Updating directory", id, data);

  const { data: rows, error } = await supabase
    .from("automation_directory_targets")
    .update(data)
    .eq("id", id)
    .select("*")
    .maybeSingle();

  if (error) {
    console.error("[updateDirectory] Supabase error", error);
    throw new Error(error.message);
  }

  console.log("[updateDirectory] Updated row", rows);

  return rows;
}
