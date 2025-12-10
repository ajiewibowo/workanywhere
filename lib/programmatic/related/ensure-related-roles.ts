// lib/programmatic/related/ensure-related-roles.ts

import { supabaseAdmin } from "@/lib/supabase/admin";
import { getAllRoleMetas, getRoleMeta } from "@/lib/programmatic/data/roles-meta";
import { buildRelatedRolesFromMeta } from "./build-related-roles";

export async function ensureRelatedRolesIfNeeded(slug: string) {
  console.log("[RELATED_ROLES][CHECK]", slug);

  // 1) Cek apakah sudah ada pathways di DB
  const { data, error } = await supabaseAdmin
    .from("role_enriched")
    .select("pathways")
    .eq("slug", slug)
    .maybeSingle();

  if (error) {
    console.error("[RELATED_ROLES][ERROR_SELECT]", slug, error);
    return;
  }

  const existing = (data as any)?.pathways as unknown[] | undefined;

  if (Array.isArray(existing) && existing.length >= 4) {
    console.log("[RELATED_ROLES][SKIP_EXISTING]", slug, "count=", existing.length);
    return;
  }

  // 2) Ambil meta target + semua meta
  const targetMeta = getRoleMeta(slug);
  if (!targetMeta) {
    console.warn("[RELATED_ROLES][NO_META]", slug);
    return;
  }

  const allMetas = getAllRoleMetas();

  const related = buildRelatedRolesFromMeta(targetMeta, allMetas, 6);

  if (!related.length) {
    console.warn("[RELATED_ROLES][EMPTY_GENERATED]", slug);
    return;
  }

  console.log(
    "[RELATED_ROLES][GENERATED]",
    slug,
    "count=",
    related.length,
    "items=",
    related.map((r) => r.slug),
  );

  // 3) Upsert ke Supabase → simpan ke pathways
  const { error: upsertError } = await supabaseAdmin
    .from("role_enriched")
    .upsert(
      {
        slug,
        pathways: related,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "slug" },
    );

  if (upsertError) {
    console.error("[RELATED_ROLES][ERROR_UPSERT]", slug, upsertError);
    return;
  }

  console.log("[RELATED_ROLES][UPSERT_OK]", slug);
}
