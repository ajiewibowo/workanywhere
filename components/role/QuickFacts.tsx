// components/role/QuickFacts.tsx

interface QuickFact {
  id: string;
  label?: string;
  value: string;
  tag?: string;
}

interface Role {
  slots?: {
    quickFacts?: QuickFact[] | null;
  } | null;
  quick_facts?: QuickFact[] | null;
}

interface QuickFactsProps {
  role: Role;
}

export function QuickFacts({ role }: QuickFactsProps) {
  // ✅ FIX: Use role.slots?.quickFacts with fallback to role.quick_facts for backward compatibility
  const facts = role.slots?.quickFacts ?? role.quick_facts ?? null;

  if (!facts || !Array.isArray(facts) || facts.length === 0) {
    return null;
  }

  return (
    <aside className="w-full lg:w-80">
      <div className="bg-wa-surface-2 rounded-xl border border-wa-border p-6 flex flex-col gap-6 shadow-sm">
        <h3 className="text-lg font-semibold text-wa-text-primary mb-4">
          Quick Facts
        </h3>

        <div className="space-y-4">
          {facts.map((fact) => (
            <div key={fact.id} className="flex flex-col gap-1">
              {fact.label && (
                <span className="text-wa-text-secondary text-xs uppercase tracking-wide">
                  {fact.label}
                </span>
              )}
              <span className="text-wa-text-primary font-medium">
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
    </aside>
  );
}
