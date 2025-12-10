// app/remote-jobs/[slug]/components/insights-ui/QuickFactsInsights.tsx

import { getRoleInsightsData } from "@/lib/roles/get-role-insights-data";

type Props = {
  roleSlug: string;
};

export async function QuickFactsInsights({ roleSlug }: Props) {
  // Ambil RoleInsightsData yang sudah include quickFactsList
  const insights = await getRoleInsightsData(roleSlug);

  if (!insights) {
    console.log("[DEBUG_QUICK_FACTS] no insights for role", roleSlug);
    return null;
  }

  // 🔍 DEBUG: lihat angka real / data yang dipakai Quick Facts
  console.log("[DEBUG_QUICK_FACTS]", roleSlug, {
    metrics: insights.metrics, // kalau ada
    quickFactsList: insights.quickFactsList,
  });

  // SAFE fallback: jika quickFactsList undefined / null → jadikan array kosong
  const facts = insights?.quickFactsList ?? [];

  // Cek array secara aman
  if (!Array.isArray(facts) || facts.length === 0) {
    console.log("[DEBUG_QUICK_FACTS] empty facts for role", roleSlug);
    return null;
  }

  return (
    <section aria-label="Quick Facts">
      <div className="rounded-2xl border border-wa-border-subtle bg-wa-surface-elevated px-6 py-5 space-y-4">
        <h3 className="text-xs font-semibold tracking-wide text-wa-text-secondary uppercase">
          Quick Facts
        </h3>

        <div className="space-y-4">
          {facts.map((fact) => (
            <div key={fact.id} className="flex flex-col gap-1">
              <span className="text-[11px] font-medium uppercase tracking-wide text-wa-text-subtle">
                {fact.label}
              </span>

              <span className="text-sm font-medium text-wa-text-primary">
                {fact.value}
              </span>

              {fact.tag && (
                <span className="mt-1 inline-flex w-fit items-center rounded-full bg-emerald-900/30 px-2 py-0.5 text-[11px] font-medium text-emerald-300">
                  {fact.tag}
                </span>
              )}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
