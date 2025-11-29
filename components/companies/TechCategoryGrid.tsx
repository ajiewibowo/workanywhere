import { resolveTechIcon } from "@/lib/techIconRegistry";
import { TechIconCard } from "./TechIconCard";

type TechCategoryGridProps = {
  title: string;
  items: string[] | null | undefined;
};

type TechItem = {
  id: string;        // normalized tech id from registry
  label: string;     // label shown in UI
  iconPath?: string; // SVG path if available
};

export function TechCategoryGrid({ title, items }: TechCategoryGridProps) {
  if (!items || items.length === 0) return null;

  // Remove duplicates and filter out empty strings
  const uniqueItems = Array.from(new Set(items.filter(Boolean)));

  if (uniqueItems.length === 0) return null;

  // Resolve all icons with their IDs
  const itemsWithIcons: TechItem[] = uniqueItems.map((rawLabel) => {
    const resolved = resolveTechIcon(rawLabel);
    return {
      id: resolved.id,
      label: resolved.label,
      iconPath: resolved.iconPath || undefined,
    };
  });

  // Deduplicate by resolved ID (e.g., "AWS" and "Amazon Web Services" both resolve to "aws")
  const seenIds = new Set<string>();
  const deduplicatedItems = itemsWithIcons.filter((item) => {
    if (seenIds.has(item.id)) {
      return false;
    }
    seenIds.add(item.id);
    return true;
  });

  if (deduplicatedItems.length === 0) return null;

  return (
    <section className="space-y-3">
      {/* Category Title */}
      <h3 className="text-xs font-semibold uppercase tracking-wide text-neutral-400">
        {title}
      </h3>

      {/* Icon Grid */}
      <div className="grid grid-cols-3 gap-3 sm:grid-cols-4 md:grid-cols-5">
        {deduplicatedItems.map((item, index) => (
          <TechIconCard
            key={`${title}-${item.id}-${index}`}
            label={item.label}
            iconPath={item.iconPath}
          />
        ))}
      </div>
    </section>
  );
}
