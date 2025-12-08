export default function RoleHeader({ title, summary }: { title: string; summary?: string }) {
  return (
    <div className="mb-14 space-y-5">
      <h1 className="text-4xl md:text-5xl font-bold tracking-tight leading-tight">
        {title}
      </h1>

      {summary && summary.length > 0 && (
        <p className="text-lg md:text-xl text-gray-300 leading-relaxed max-w-2xl">
          {summary}
        </p>
      )}
    </div>
  );
}
