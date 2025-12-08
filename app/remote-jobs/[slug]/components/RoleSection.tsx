export default function RoleSection({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="mb-14">
      <h2 className="text-2xl md:text-3xl font-semibold mb-6 tracking-tight relative">
        <span className="absolute -bottom-3 left-0 w-12 h-[1px] bg-gray-800"></span>
        {title}
      </h2>
      <div className="space-y-5">{children}</div>
    </section>
  );
}
