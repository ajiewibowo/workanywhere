// Related Roles Grid v2 - Cleaner, responsive, optimized for SEO

interface RelatedRolesGridProps {
  roles: string | string[];
}

export default function RelatedRolesGrid({ roles }: RelatedRolesGridProps) {
  // Handle both string (old format) and array (new format)
  let rolesList: string[] = [];

  if (typeof roles === "string") {
    if (!roles || roles.length < 5) return null;
    rolesList = roles
      .split("*")
      .map((l) => l.trim())
      .filter((l) => l.length > 0);
  } else if (Array.isArray(roles)) {
    rolesList = roles.filter((r) => r && r.trim().length > 0);
  }

  if (rolesList.length === 0) return null;

  return (
    <section className="mt-10 mb-8 space-y-4">
      <h2 className="text-xl font-semibold tracking-tight">Related Remote Roles</h2>
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
        {rolesList.slice(0, 8).map((roleItem, idx) => {
          // Handle markdown format [label](url) or plain slug
          const isMarkdown = roleItem.includes("[") && roleItem.includes("]");
          const label = isMarkdown
            ? roleItem.replace(/\[(.*?)\]\(.*?\)/, "$1")
            : roleItem.replace(/-/g, " ");
          const slug = isMarkdown
            ? roleItem.match(/\((.*?)\)/)?.[1]?.replace(/.*\//, "") ?? roleItem
            : roleItem;
          const url = `/remote-jobs/${slug}`;

          return (
            <a
              key={idx}
              href={url}
              className="
                block
                rounded-lg
                border
                border-wa-surface-3
                bg-wa-surface-1
                p-3
                hover:bg-wa-surface-2
                hover:border-wa-accent
                transition-all
                duration-200
              "
            >
              <div className="text-sm font-medium tracking-tight capitalize">
                {label}
              </div>
            </a>
          );
        })}
      </div>
    </section>
  );
}
