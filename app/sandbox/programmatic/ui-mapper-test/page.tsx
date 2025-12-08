// app/sandbox/programmatic/ui-mapper-test/page.tsx
import { mapMarkdownToRoleJSON } from "@/lib/programmatic/ui-mapper";
import RoleTemplatePremium from "@/lib/programmatic/templates/RoleTemplatePremium";

const sampleMarkdown = `## Overview
Software engineers build systems that power modern applications and services.

## Responsibilities
- Design and implement software solutions
- Write clean, maintainable code
- Debug and fix issues in production systems
- Collaborate with cross-functional teams

## Skills
- Programming languages (JavaScript, TypeScript, Python)
- System design and architecture
- Debugging and problem-solving
- Collaboration and communication

## Market Signals
The demand for software engineers continues to grow.

## Related Roles
- Frontend Developer
- Backend Developer
- DevOps Engineer
- Full Stack Developer
`;

export default function UIMapperTestPage() {
  const base = mapMarkdownToRoleJSON(sampleMarkdown);

  const content = {
    ...base,
    salary: {
      min: 80000,
      max: 170000,
      region: "Global remote"
    },
    // ⚠️ MOCK ONLY - Sandbox demo data
    // Real role pages now use Phase 28 marketFacts from engine
    marketFacts: {
      // Phase 6-style hero tags
      tags: ["Remote-friendly", "Mid-Senior level"],

      // Salary source info
      source: "WA.pro remote salary dataset",

      // Role Signals (right column)
      trendLabel: "High demand",
      activeRoles: 175,
      velocity: "Fast hiring",

      // Market Insights
      topCompanies: ["Stripe", "ClickHouse", "Remote", "Canva"]
    }
  };

  return (
    <div className="w-full min-h-screen bg-[#020617] text-gray-100 py-10">
      <RoleTemplatePremium roleName="Software Engineer" content={content} />
    </div>
  );
}
