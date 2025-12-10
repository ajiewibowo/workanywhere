// lib/programmatic/data/slug-registry-builder.ts
"use server";

import { supabaseAdmin } from "@/lib/supabase/admin";
import { normalizeRoleSlugV2 } from "@/lib/programmatic/utils/normalize-role-slug";
import { isRemoteEligible } from "@/lib/programmatic/filters/remote-role-filter";

export type SlugRegistryItem = {
  slug: string;
  status: "pending" | "enriched" | "failed";
  lastEnrichedAt: string | null;
};

export async function buildSlugRegistry(): Promise<SlugRegistryItem[]> {
  // Ambil distinct role title dari jobs table
  const { data, error } = await supabaseAdmin
    .from("jobs")
    .select("title")
    .not("title", "is", null)
    .limit(5000);

  if (error) {
    console.error("[REGISTRY_BUILDER] Error querying jobs", error);
    return [];
  }

  const titles = (data ?? []).map((row) => row.title).filter(Boolean);

  // Normalisasi → slug (v2) + Remote Filter
  const slugSet = new Set<string>();
  titles.forEach((title) => {
    // 1) Filter remote-eligible dulu (pakai raw title)
    if (!isRemoteEligible(title)) {
      return;
    }

    // 2) Normalize ke slug v2
    const slug = normalizeRoleSlugV2(title);
    if (slug) {
      slugSet.add(slug);
    }
  });

  const items: SlugRegistryItem[] = Array.from(slugSet)
    .sort()
    .map((slug) => ({
      slug,
      status: "pending" as const,
      lastEnrichedAt: null,
    }));

  console.log(`[REGISTRY_BUILDER] v2 total=${items.length}`);

  return items;
}
