/**
 * Role Template
 * 
 * Composes blocks for role pages.
 * Part of Programmatic Engine v1 - Skeleton implementation.
 */

import type { RoleEntity } from "../entity-resolver";
import type { ProgrammaticJob } from "../data-loader";
import { RoleOverviewBlock } from "../block-composer/role-overview";
import { LiveJobsBlock } from "../block-composer/live-jobs";

interface RoleTemplateProps {
  entity: RoleEntity;
  jobs: ProgrammaticJob[];
}

export function RoleTemplate({ entity, jobs }: RoleTemplateProps) {
  return (
    <div className="min-h-screen">
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <RoleOverviewBlock entity={entity} />
        <LiveJobsBlock entity={entity} jobs={jobs} />
      </div>
    </div>
  );
}

