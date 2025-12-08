export default function RoleCard({ children }: { children: React.ReactNode }) {
  return (
    <div
      className="
        rounded-xl 
        border border-gray-800 
        bg-gradient-to-b from-gray-900 to-gray-950 
        px-6 py-5 
        shadow-[0_0_20px_rgba(0,0,0,0.15)]
        transition-all duration-300 hover:shadow-[0_0_28px_rgba(0,0,0,0.25)] hover:border-gray-700
      "
    >
      <div className="[&>ul>li]:pl-3 [&>ul>li]:mb-1.5 [&>ul>li]:marker:text-blue-400 
                      [&>p]:leading-relaxed [&>p]:text-gray-300">
        {children}
      </div>
    </div>
  );
}
