// app/remote-jobs/[slug]/components/KeySkillsPremium.tsx

interface KeySkillsPremiumProps {
  skills: string[];
}

export default function KeySkillsPremium({ skills }: KeySkillsPremiumProps) {
  if (!skills || skills.length === 0) {
    return null;
  }

  // Max 8 skills
  const displaySkills = skills.slice(0, 8);

  return (
    <section className="w-full">
      <h2 className="text-xl font-semibold text-wa-text-primary mb-4">
        Key Skills
      </h2>

      <div className="flex flex-wrap gap-2">
        {displaySkills.map((skill) => (
          <span
            key={skill}
            className="rounded-full bg-wa-surface-2 px-3 py-1 text-sm text-wa-text-primary border border-wa-surface-3"
          >
            {skill}
          </span>
        ))}
      </div>
    </section>
  );
}
