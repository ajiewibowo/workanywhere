type TechIconCardProps = {
  iconPath?: string;
  label: string;
};

/**
 * Generate smart initials from tech label
 * - Multi-word: take first letter of first 2 words (e.g., "Google Cloud" → "GC")
 * - Single word: take first 2 characters (e.g., "Python" → "PY")
 */
function getInitials(label: string): string {
  const parts = label.split(/[\/\-\s]+/).filter(Boolean);

  if (parts.length === 1) {
    const clean = parts[0].replace(/[^a-zA-Z0-9]/g, "");
    return clean.slice(0, 2).toUpperCase();
  }

  return (parts[0][0] + parts[1][0]).toUpperCase();
}

/**
 * Gradient color combinations for fallback icons
 */
const GRADIENTS = [
  "from-emerald-400 to-cyan-500",
  "from-sky-400 to-indigo-500",
  "from-amber-400 to-orange-500",
  "from-fuchsia-400 to-rose-500",
  "from-teal-400 to-emerald-500",
];

/**
 * Pick consistent gradient based on label hash
 * Same label always gets same gradient color
 */
function pickGradient(label: string): string {
  let hash = 0;
  for (let i = 0; i < label.length; i++) {
    hash = (hash * 31 + label.charCodeAt(i)) | 0;
  }
  const idx = Math.abs(hash) % GRADIENTS.length;
  return GRADIENTS[idx];
}

export function TechIconCard({ iconPath, label }: TechIconCardProps) {
  const initials = getInitials(label);
  const gradient = pickGradient(label);

  return (
    <div className="flex flex-col items-center gap-1">
      {/* Icon Card - 56x56 */}
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-neutral-800 bg-neutral-950/60 shadow-sm transition-all hover:-translate-y-0.5 hover:border-neutral-700">
        {iconPath ? (
          <img
            src={iconPath}
            alt={label}
            className="h-7 w-7 object-contain"
          />
        ) : (
          <div
            className={`flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br text-[11px] font-semibold tracking-tight text-white shadow-md ${gradient}`}
          >
            {initials}
          </div>
        )}
      </div>

      {/* Label */}
      <span className="text-[11px] leading-none text-neutral-400">
        {label}
      </span>
    </div>
  );
}
