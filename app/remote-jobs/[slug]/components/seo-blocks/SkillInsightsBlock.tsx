// app/remote-jobs/[slug]/components/seo-blocks/SkillInsightsBlock.tsx

interface SkillInsightsBlockProps {
  skills: string | null;
}

export function SkillInsightsBlock({ skills }: SkillInsightsBlockProps) {
  if (!skills || skills.trim().length === 0) return null;

  // Parse skills - can be newline-separated or comma-separated
  // But be careful not to split mid-sentence
  const skillList = skills
    .split(/\n/)
    .map(s => s.trim())
    .filter(s => s.length > 0);

  return (
    <section className="space-y-4">
      <h2 className="wa-seo-heading text-lg sm:text-xl font-semibold text-neutral-900 dark:text-neutral-50 flex items-center gap-2">
        <span>🧠</span>
        <span>Key Skills & Technical Requirements</span>
      </h2>
      <div className="wa-seo-card mt-4 rounded-xl border border-neutral-200/60 bg-white text-neutral-900 shadow-sm p-5">
        {skillList.length > 1 ? (
          <ul className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {skillList.map((skill, idx) => (
              <li
                key={idx}
                className="wa-seo-pill bg-neutral-50 rounded-lg px-3 py-2 border border-neutral-200/60 text-sm text-neutral-800"
              >
                {skill}
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-neutral-700 dark:text-neutral-200 leading-relaxed whitespace-pre-wrap">{skills}</p>
        )}
      </div>
    </section>
  );
}
