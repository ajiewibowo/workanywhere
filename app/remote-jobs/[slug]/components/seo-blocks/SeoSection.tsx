// app/remote-jobs/[slug]/components/seo-blocks/SeoSection.tsx

import type { SeoBlocks } from "@/lib/programmatic/slots/load-seo-blocks";
import { FAQBlock } from "./FAQBlock";
import { InsightsBlock } from "./InsightsBlock";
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
    <div className="w-full max-w-screen-xl mx-auto px-4 pb-16 pt-4 space-y-10">
      <div className="h-px bg-wa-surface-3" />
      <section className="space-y-6">
        <h2 className="text-2xl font-semibold">Deep Dive for this Role</h2>
        <p className="text-sm text-wa-text-secondary">
          Additional insights, FAQs, and career pathways for this role, based on aggregated remote job data.
        </p>
      </section>
      <FAQBlock faq={blocks.faq} />
      <CareerPathwaysBlock items={blocks.careerPathways} />
      <SignalsBlock text={blocks.marketSignals} />
      <InsightsBlock insights={blocks.skillInsights} longForm={blocks.longForm} />
    </div>
  );
}
