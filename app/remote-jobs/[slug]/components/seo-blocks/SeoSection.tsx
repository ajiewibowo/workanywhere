// app/remote-jobs/[slug]/components/seo-blocks/SeoSection.tsx

import type { SeoBlocks } from "@/lib/programmatic/slots/load-seo-blocks";
import { FAQBlock } from "./FAQBlock";
import { InsightsBlock } from "./InsightsBlock";
import { SkillInsightsBlock } from "./SkillInsightsBlock";
import { CareerPathwaysBlock } from "./CareerPathwaysBlock";
import { SignalsBlock } from "./SignalsBlock";

interface SeoSectionProps {
  blocks: SeoBlocks;
}

export function SeoSection({ blocks }: SeoSectionProps) {
  const hasAny =
    blocks.faq.length > 0 ||
    (blocks.skillInsights && blocks.skillInsights.length > 0) ||
    (blocks.longForm && blocks.longForm.length > 0) ||
    (blocks.marketSignals && blocks.marketSignals.length > 0) ||
    blocks.careerPathways.length > 0;

  if (!hasAny) return null;

  return (
    <div className="w-full py-12 border-t border-neutral-200/60 dark:border-neutral-800/60">
      <div className="max-w-4xl mx-auto px-4 lg:px-0 space-y-8">
        <div className="space-y-2">
          <p className="text-xs uppercase tracking-[0.18em] text-neutral-500 dark:text-neutral-400 font-semibold">
            More Insights About This Role
          </p>
          <div className="h-px bg-neutral-200 dark:bg-neutral-700" />
        </div>
        <InsightsBlock longForm={blocks.longForm} />
        <SkillInsightsBlock skills={blocks.skillInsights} />
        <SignalsBlock text={blocks.marketSignals} />
        <FAQBlock faq={blocks.faq} />
        <CareerPathwaysBlock items={blocks.careerPathways} />
      </div>
    </div>
  );
}
