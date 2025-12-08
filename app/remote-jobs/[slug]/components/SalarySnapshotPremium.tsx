// app/remote-jobs/[slug]/components/SalarySnapshotPremium.tsx

interface SalarySnapshotPremiumProps {
  slots: {
    low: number | null;
    median: number | null;
    high: number | null;
  };
}

function formatNumber(num: number): string {
  return num.toLocaleString();
}

export default function SalarySnapshotPremium({ slots }: SalarySnapshotPremiumProps) {
  const { low, median, high } = slots;

  // If salary data is invalid (low or high is null/0), show fallback
  if (!low || !high) {
    return (
      <section className="w-full">
        <div className="bg-wa-surface-2 border border-wa-surface-3 rounded-xl p-8 shadow-sm">
          <h2 className="text-lg font-semibold text-wa-text-primary mb-2">
            Salary Snapshot
          </h2>
          <div className="text-sm text-wa-text-secondary space-y-2">
            <p>Salary data is not available yet.</p>
            <p>We&#39;re still collecting more remote jobs for this role to estimate a reliable range.</p>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="w-full">
      <div className="bg-wa-surface-2 border border-wa-surface-3 rounded-xl p-8 shadow-sm">
        <h2 className="text-lg font-semibold text-wa-text-primary mb-4">
          Salary Snapshot
        </h2>
        
        {/* Very large text for salary range */}
        <p className="text-3xl font-semibold text-wa-text-primary mb-2">
          ${formatNumber(low)} – ${formatNumber(high)}
        </p>
        
        {/* Median if available */}
        {median && (
          <p className="text-wa-text-secondary text-sm mb-1">
            Median: ${formatNumber(median)}
          </p>
        )}
        
        {/* Subtext */}
        <p className="text-xs text-wa-text-muted">per year (USD)</p>
        
        {/* Subtle note */}
        <p className="text-xs text-wa-text-muted">
          based on market estimates from remote job data
        </p>
      </div>
    </section>
  );
}
