import { createServerClient } from "@/lib/supabase/server";
import type { FooterSkillConfig } from "@/lib/skillFooterConfig";

export async function getTopSkillsForFooter(
  allSkillConfig: FooterSkillConfig[],
  limit = 20
): Promise<FooterSkillConfig[]> {
  const supabase = createServerClient();

  // Blacklist slug yang tidak boleh muncul di footer (page masih kosong/belum matang)
  const blacklist = new Set(["mongodb", "docker", "css", "problem-solving"]);

  // Ambil list slug dari config yang ISINYA valid di site, exclude blacklist
  const slugs = allSkillConfig
    .map((s) => s.slug.toLowerCase())
    .filter((slug) => !blacklist.has(slug));

  const { data, error } = await supabase
    .from("skill_job_counts")
    .select("skill_slug, job_count")
    .in("skill_slug", slugs) // hanya skill yang punya config/landing page
    .gt("job_count", 0)
    .order("job_count", { ascending: false });

  if (error || !data || data.length === 0) {
    // fallback: kembalikan config awal (biar footer tetap jalan kalau error)
    return allSkillConfig.slice(0, limit);
  }

  // gabungkan dengan config untuk dapat label + path
  const bySlug = new Map(
    allSkillConfig.map((cfg) => [cfg.slug.toLowerCase(), cfg])
  );

  const merged = data
    .map((row) => {
      const cfg = bySlug.get(row.skill_slug);
      if (!cfg) return null;
      return {
        slug: cfg.slug,
        label: cfg.label,
        jobCount: row.job_count as number,
      };
    })
    .filter(Boolean) as { slug: string; label: string; jobCount: number }[];

  // urutkan menurut jobCount desc (sudah di-query, tapi pastikan)
  merged.sort((a, b) => b.jobCount - a.jobCount);

  // batasi sesuai limit
  return merged.slice(0, limit).map((item) => ({
    slug: item.slug,
    label: item.label,
  }));
}

