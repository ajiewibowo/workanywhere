/**
 * Role Overview Block
 * 
 * Displays overview information for a role entity.
 * Part of Programmatic Engine v1 - Skeleton implementation.
 */

import type { RoleEntity } from "../entity-resolver";

interface RoleOverviewBlockProps {
  entity: RoleEntity;
}

export function RoleOverviewBlock({ entity }: RoleOverviewBlockProps) {
  return (
    <section className="mb-8">
      <h1 className="text-3xl md:text-4xl font-semibold tracking-tight text-foreground mb-4">
        Remote {entity.name} Jobs
      </h1>
      <p className="text-base md:text-lg text-muted-foreground max-w-3xl">
        Find curated remote {entity.name.toLowerCase()} jobs from verified companies worldwide.
        All positions are updated daily and include full-time, part-time, and contract opportunities.
      </p>
    </section>
  );
}

