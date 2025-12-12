// lib/programmatic/ui-mapper/RolePageRenderer.tsx
// Phase 31: Renderer untuk UI Mapper blocks

import React from "react";
import type { UIBlocks } from "./buildUIBlocksForRole";
import RoleOverviewBlock from "@/app/sandbox/programmatic/components/role/RoleOverviewBlock";
import SkillsBlock from "@/app/sandbox/programmatic/components/role/SkillsBlock";
import MarketSignalsBlock from "@/app/sandbox/programmatic/components/role/MarketSignalsBlock";
import QuickFactsBlock from "@/app/sandbox/programmatic/components/role/QuickFactsBlock";

type RolePageRendererProps = {
  blocks: UIBlocks;
};

/**
 * Universal renderer for UI Mapper blocks
 * Maps each block type to appropriate component
 */
export default function RolePageRenderer({ blocks }: RolePageRendererProps) {
  if (!blocks || blocks.length === 0) {
    return (
      <div className="max-w-screen-xl mx-auto px-4 py-8">
        <p className="text-wa-text-secondary">No content available</p>
      </div>
    );
  }

  // Group blocks by type for organized rendering
  const overviewBlock = blocks.find((b) => b.type === "overview");
  const skillsBlock = blocks.find((b) => b.type === "skills");
  const signalsBlock = blocks.find((b) => b.type === "signals");
  const quickfactsBlock = blocks.find((b) => b.type === "quickfacts");

  return (
    <div className="max-w-screen-xl mx-auto px-4 py-8">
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
        {quickfactsBlock && (
          <QuickFactsBlock
            data={{
              family: (quickfactsBlock.data.family as string) || null,
              seniority: (quickfactsBlock.data.seniority as string) || null,
              remoteLevel: (quickfactsBlock.data.remoteLevel as string) || null,
              category: (quickfactsBlock.data.category as string) || null,
            }}
          />
        )}
      </div>
    </div>
  );
}
