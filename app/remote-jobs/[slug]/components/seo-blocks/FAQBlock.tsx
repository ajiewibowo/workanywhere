// app/remote-jobs/[slug]/components/seo-blocks/FAQBlock.tsx

import type { SeoBlocks } from "@/lib/programmatic/slots/load-seo-blocks";

interface FAQBlockProps {
  faq: SeoBlocks["faq"];
}

export function FAQBlock({ faq }: FAQBlockProps) {
  if (!faq.length) return null;

  return (
    <section className="space-y-4">
      <h2 className="text-xl font-semibold">Frequently Asked Questions</h2>
      <div className="space-y-3">
        {faq.map((item, idx) => (
          <div
            key={idx}
            className="rounded-xl bg-wa-surface-2 p-4 border border-wa-surface-3"
          >
            <h3 className="text-sm font-medium mb-1">{item.question}</h3>
            <p className="text-sm text-wa-text-secondary">{item.answer}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
