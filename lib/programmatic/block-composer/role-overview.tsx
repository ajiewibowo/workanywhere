import { ProgrammaticRoleConfig } from "../types";

interface RoleOverviewBlockProps {
  config: ProgrammaticRoleConfig;
}

export function RoleOverviewBlock({ config }: RoleOverviewBlockProps) {
  return (
    <section className="mb-8">
      <h1 className="text-3xl md:text-4xl font-bold mb-4">{config.h1}</h1>
      <p className="text-lg text-muted-foreground mb-6">
        Discover remote {config.label.toLowerCase()} opportunities from verified
        companies worldwide. Work from anywhere and join a global community of
        professionals.
      </p>
      <ul className="space-y-2 text-muted-foreground">
        <li className="flex items-start">
          <span className="mr-2">•</span>
          <span>
            Browse curated {config.label.toLowerCase()} positions updated daily
          </span>
        </li>
        <li className="flex items-start">
          <span className="mr-2">•</span>
          <span>100% remote-friendly companies</span>
        </li>
        <li className="flex items-start">
          <span className="mr-2">•</span>
          <span>Competitive salaries and flexible schedules</span>
        </li>
      </ul>
    </section>
  );
}

