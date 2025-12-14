// lib/programmatic/ui-mapper/RoleSEOBlocks.tsx
// PATCH 3: Legacy SEO blocks component (immutable)

import { SeoSection } from "@/app/remote-jobs/[slug]/components/seo-blocks/SeoSection";
import { loadSeoBlocks } from "@/lib/programmatic/slots/load-seo-blocks";

interface RoleSEOBlocksProps {
  slug: string;
}

/**
 * Legacy SEO Blocks - Immutable
 * Renders SEO blocks from DB slots (FAQ, Skill Insights, Market Signals, Long Form)
 * This component is ALWAYS rendered and cannot be overridden by Phase31 blocks
 */
export async function RoleSEOBlocks({ slug }: RoleSEOBlocksProps) {
  const blocks = await loadSeoBlocks(slug);
  return <SeoSection blocks={blocks} />;
}

