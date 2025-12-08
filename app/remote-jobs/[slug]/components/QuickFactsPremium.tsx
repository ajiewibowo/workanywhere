// app/remote-jobs/[slug]/components/QuickFactsPremium.tsx

import type { PremiumSlots } from "@/lib/programmatic/slots/slot-mapper";

interface QuickFactsPremiumProps {
  slots: PremiumSlots;
}

export default function QuickFactsPremium({ slots }: QuickFactsPremiumProps) {
  const quickFacts = slots.quickFacts;
  const salaryLabel = quickFacts?.salaryLabel ?? null;
  const activeRoles = quickFacts?.activeRoles ?? 0;
  const dominantTech = quickFacts?.dominantTech || [];
  const remoteStatus = quickFacts?.remoteStatus || "Unknown";
  const seniority = quickFacts?.seniority || "Mid";

  return (
    <aside className="w-full">
      <div className="rounded-xl bg-wa-surface-2 border border-wa-surface-3 p-6 space-y-4 shadow-sm">
        <h2 className="text-xl font-semibold text-wa-text-primary mb-4">
          Quick Facts
        </h2>

        {/* Salary Range */}
        <div>
          <dt className="text-xs text-wa-text-muted">Salary Range</dt>
          <dd className="text-sm font-medium">
            {salaryLabel ?? "Not enough data yet"}
          </dd>
        </div>

        {/* Active Remote Roles */}
        {activeRoles > 0 && (
          <div>
            <div className="text-wa-text-secondary text-sm mb-1">Active Remote Roles</div>
            <div className="text-wa-text-primary font-medium">
              {activeRoles.toLocaleString()}
            </div>
          </div>
        )}

        {/* Dominant Tech Stack */}
        {dominantTech.length > 0 && (
          <div>
            <div className="text-wa-text-secondary text-sm mb-1">Dominant Tech Stack</div>
            <div className="flex flex-wrap gap-2 mt-1">
              {dominantTech.slice(0, 3).map((tech, idx) => (
                <span
                  key={idx}
                  className="px-2 py-1 text-xs rounded-full bg-wa-surface-3 text-wa-text-secondary"
                >
                  {tech}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Remote Status */}
        <div>
          <div className="text-wa-text-secondary text-sm mb-1">Remote Status</div>
          <div className="text-wa-text-primary font-medium">{remoteStatus}</div>
        </div>

        {/* Seniority */}
        <div>
          <div className="text-wa-text-secondary text-sm mb-1">Seniority</div>
          <div className="text-wa-text-primary font-medium">{seniority}</div>
        </div>
      </div>
    </aside>
  );
}
