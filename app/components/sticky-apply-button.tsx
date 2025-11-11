"use client";

import { Button } from "../components/ui/button";
import { ApplyButton } from "@/components/job-apply-button";

interface StickyApplyButtonProps {
  applyUrl: string | null;
  jobSlug: string | null;
}

export function StickyApplyButton({ applyUrl, jobSlug }: StickyApplyButtonProps) {
  if (!applyUrl || !jobSlug) return null;

  return (
    <>
      {/* Desktop: Sticky top button */}
      <div className="hidden md:block fixed top-[80px] left-0 right-0 z-40 bg-background/80 backdrop-blur-sm border-b border-border">
        <div className="max-w-5xl mx-auto px-4 py-3">
          <ApplyButton
            jobSlug={jobSlug}
            className="inline-flex w-full md:w-auto items-center justify-center rounded-lg bg-primary px-6 py-2.5 text-sm font-medium text-primary-foreground hover:bg-primary/90 transition shadow-sm hover:shadow-md"
          >
            Apply Now
          </ApplyButton>
        </div>
      </div>

      {/* Mobile: Fixed bottom button */}
      <div className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-background/95 backdrop-blur-sm border-t border-border p-4">
        <ApplyButton
          jobSlug={jobSlug}
          className="inline-flex w-full items-center justify-center rounded-lg bg-primary px-6 py-3 text-sm font-medium text-primary-foreground hover:bg-primary/90 transition shadow-sm"
        >
          Apply Now
        </ApplyButton>
      </div>
    </>
  );
}

