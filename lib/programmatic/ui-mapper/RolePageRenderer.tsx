// lib/programmatic/ui-mapper/RolePageRenderer.tsx
// Phase 31: Renderer untuk UI Mapper blocks

import React from "react";
import type { UIBlocks } from "./buildUIBlocksForRole";
import RoleOverviewBlock from "@/app/sandbox/programmatic/components/role/RoleOverviewBlock";
import SkillsBlock from "@/app/sandbox/programmatic/components/role/SkillsBlock";
import MarketSignalsBlock from "@/app/sandbox/programmatic/components/role/MarketSignalsBlock";
import { RoleSEOBlocks } from "./RoleSEOBlocks";
// QuickFactsBlock removed - using legacy component instead

type RolePageRendererProps = {
  blocks: UIBlocks;
  slug: string; // PATCH 3: Required for SEO blocks
};

/**
 * Universal renderer for UI Mapper blocks
 * PATCH 3: Legacy SEO blocks are rendered first (immutable), then Phase31 blocks filtered by zone
 * Maps each block type to appropriate component
 */
export default async function RolePageRenderer({ blocks, slug }: RolePageRendererProps) {
  // PATCH 3: Filter Phase31 blocks by zone - only render 'below-hero' blocks
  // Hero, SEO, Salary, QuickFacts are immutable and rendered via legacy components
  const phase31Blocks = blocks.filter((b) => b.zone === "below-hero");

  // Group blocks by type for organized rendering
  const overviewBlock = phase31Blocks.find((b) => b.type === "overview");
  const skillsBlock = phase31Blocks.find((b) => b.type === "skills");
  const signalsBlock = phase31Blocks.find((b) => b.type === "signals");
  // QuickFacts bypassed - using legacy component instead
  // Salary bypassed - using legacy component instead

  return (
    <div className="max-w-screen-xl mx-auto px-4 py-8">
      {/* PATCH 3: LEGACY SEO BLOCKS (IMMUTABLE) - Rendered first */}
      <RoleSEOBlocks slug={slug} />

      {/* PATCH 3: PHASE31 BLOCKS — ADDITIVE ONLY (below-hero zone) */}
      <div className="space-y-10">
        {/* Overview Block */}
        {overviewBlock && (
          <RoleOverviewBlock
            data={{
              title: (overviewBlock.data.title as string) || null,
              summary: (overviewBlock.data.summary as string) || null,
            }}
          />
        )}

        {/* Skills Block */}
        {skillsBlock && (
          <SkillsBlock
            data={(skillsBlock.data.skills as string[]) || null}
          />
        )}

        {/* Market Signals Block */}
        {signalsBlock && (
          <MarketSignalsBlock
            data={{
              activity: (signalsBlock.data.activity as string) || null,
              openings: (signalsBlock.data.openings as number) || null,
              trend: (signalsBlock.data.trend as string) || null,
            }}
          />
        )}

        {/* Quick Facts Block */}
        {/* REMOVED: QuickFacts bypassed from UI mapper - using legacy component instead */}
      </div>
    </div>
  );
}
