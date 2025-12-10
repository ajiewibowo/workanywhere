"use client";

import type { SeoBlocks } from "@/lib/programmatic/slots/load-seo-blocks";
import { useState } from "react";

interface FAQBlockProps {
  faq: SeoBlocks["faq"];
}

export function FAQBlock({ faq }: FAQBlockProps) {
  const [openIndexes, setOpenIndexes] = useState<Set<number>>(new Set([0]));

  if (!faq.length) return null;

  const toggleItem = (idx: number) => {
    const newSet = new Set(openIndexes);
    if (newSet.has(idx)) {
      newSet.delete(idx);
    } else {
      newSet.add(idx);
    }
    setOpenIndexes(newSet);
  };

  const handleKeyDown = (e: React.KeyboardEvent, idx: number) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      toggleItem(idx);
    }
  };

  return (
    <section className="space-y-4">
      <h2 className="wa-seo-heading text-lg sm:text-xl font-semibold text-neutral-900 dark:text-neutral-50">
        Frequently Asked Questions
      </h2>
      <div className="space-y-4">
        {faq.map((item, idx) => {
          const isOpen = openIndexes.has(idx);
          return (
            <div key={idx} className="rounded-xl overflow-hidden">
              <button
                onClick={() => toggleItem(idx)}
                onKeyDown={(e) => handleKeyDown(e, idx)}
                className="wa-seo-card w-full flex items-center justify-between gap-2 rounded-xl border border-neutral-200/60 bg-white px-4 py-3 cursor-pointer hover:bg-neutral-50 transition-colors"
                aria-expanded={isOpen}
              >
                <span className="font-medium text-neutral-900 dark:text-neutral-100 text-left">
                  {item.question}
                </span>
                <svg
                  className={`w-5 h-5 text-neutral-500 dark:text-neutral-400 transition-transform flex-shrink-0 ${
                    isOpen ? "rotate-180" : ""
                  }`}
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M19 9l-7 7-7-7"
                  />
                </svg>
              </button>
              {isOpen && (
                <div className="wa-seo-card px-4 pb-4 pt-2 text-sm text-neutral-700 leading-relaxed bg-white border-x border-b border-neutral-200/60 rounded-b-xl -mt-2">
                  {item.answer}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
