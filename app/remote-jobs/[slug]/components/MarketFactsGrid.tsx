import RoleCard from "./RoleCard";

export default function MarketFactsGrid({ text }: { text: string }) {
  if (!text || text.length < 5) return null;

  // Parse bullet points (• point)
  const items = text
    .split("•")
    .map((i) => i.trim())
    .filter((i) => i.length > 0);

  if (items.length === 0) return null;

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      {items.map((item, idx) => (
        <RoleCard key={idx}>
          <p className="text-sm leading-relaxed">{item}</p>
        </RoleCard>
      ))}
    </div>
  );
}
