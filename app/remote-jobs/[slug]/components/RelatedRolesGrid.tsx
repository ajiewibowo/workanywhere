export default function RelatedRolesGrid({ roles }: { roles: string }) {
  if (!roles || roles.length < 5) return null;

  const links = roles
    .split("*")
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  if (links.length === 0) return null;

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
      {links.map((l, idx) => {
        const label = l.replace(/\[(.*?)\]\(.*?\)/, "$1");
        const url = l.match(/\((.*?)\)/)?.[1] ?? "#";

        return (
          <a
            key={idx}
            href={url}
            className="
              px-4 py-3 rounded-lg 
              bg-gray-900 border border-gray-800 
              hover:bg-gray-800 hover:border-gray-700
              transition-all text-sm
              flex items-center justify-between
              group
            "
          >
            <span className="text-gray-200 group-hover:text-white">{label}</span>
            <span className="opacity-0 group-hover:opacity-100 transition text-blue-400">
              →
            </span>
          </a>
        );
      })}
    </div>
  );
}
