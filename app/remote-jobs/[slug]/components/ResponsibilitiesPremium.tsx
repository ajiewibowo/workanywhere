// app/remote-jobs/[slug]/components/ResponsibilitiesPremium.tsx

interface ResponsibilitiesPremiumProps {
  items: string[];
}

export default function ResponsibilitiesPremium({ items }: ResponsibilitiesPremiumProps) {
  if (!items || items.length === 0) {
    return null;
  }

  // Max 6 responsibilities
  const displayItems = items.slice(0, 6);

  return (
    <section className="w-full">
      <h2 className="text-xl font-semibold text-wa-text-primary mb-4">
        Key Responsibilities
      </h2>

      <ul className="space-y-2 text-wa-text-secondary text-sm leading-relaxed">
        {displayItems.map((item, index) => (
          <li key={index} className="flex items-start">
            <span className="mr-2 text-wa-text-primary">•</span>
            <span>{item}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
