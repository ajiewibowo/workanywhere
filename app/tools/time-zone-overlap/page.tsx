import type { Metadata } from "next";
import Link from "next/link";
import { TimeZoneOverlapCalculator } from "@/app/components/tools/time-zone-overlap-calculator";
import { buildCanonical } from "@/lib/seo";
import { softwareApplicationSchema } from "@/lib/tools/schema/software-application";
import { ToolCtaSection } from "@/lib/tools/components/ToolCtaSection";
import { RecommendedJobsSection } from "@/lib/tools/components/RecommendedJobsSection";
import { getRecommendedJobs, type ToolCtaContext } from "@/lib/programmatic/job-recommendations";

export const metadata: Metadata = {
  title: "Time Zone Overlap Calculator – WorkAnywhere.pro",
  description:
    "Find friendly meeting hours across time zones. Calculate your daily overlap window so remote teams can work together without 2 AM calls.",
  alternates: {
    canonical: buildCanonical("/tools/time-zone-overlap"),
  },
  openGraph: {
    title: "Time Zone Overlap Calculator – WorkAnywhere.pro",
    description:
      "Find the best meeting times for remote teams across different time zones. Calculate working hours overlap for better collaboration.",
    url: "https://www.workanywhere.pro/tools/time-zone-overlap",
    type: "website",
  },
  twitter: {
    title: "Time Zone Overlap Calculator – WorkAnywhere.pro",
    description:
      "Calculate time zone overlap for remote teams. Find the best meeting times across different time zones.",
  },
};

export default async function TimeZoneOverlapPage() {
  const softwareSchema = softwareApplicationSchema({
    name: "Time Zone Overlap Calculator",
    description:
      "Find the best meeting times for remote teams across different time zones. Calculate working hours overlap for better collaboration.",
    slug: "time-zone-overlap",
  });

  const ctaContext: ToolCtaContext = {
    type: 'time_zone_overlap',
    title: 'Time Zone Overlap Calculator',
  };

  const recommendedJobs = await getRecommendedJobs(ctaContext, { limit: 5 });

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 md:py-16">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(softwareSchema),
        }}
      />
      <div className="mb-8 space-y-3">
        <h1 className="text-2xl font-semibold tracking-tight md:text-3xl">
          Time Zone Overlap Calculator
        </h1>
        <p className="max-w-2xl text-sm text-muted-foreground md:text-base">
          See when you and your teammates are online at the same time. Pick two
          time zones and working hours to find your most humane meeting window.
        </p>
      </div>

      <TimeZoneOverlapCalculator />

      <ToolCtaSection context={ctaContext} />

      <RecommendedJobsSection jobs={recommendedJobs} />

      {/* Closing CTA section */}
      <section className="mt-12 md:mt-16">
        <div className="rounded-2xl border border-emerald-500/30 bg-gradient-to-r from-emerald-500/15 via-emerald-400/10 to-teal-500/20 p-6 text-center md:p-8">
          <h2 className="text-lg font-semibold tracking-tight md:text-2xl">
            Work shouldn't need midnight meetings.
          </h2>
          <p className="mt-3 text-sm text-muted-foreground md:text-base">
            WorkAnywhere.pro helps you find remote companies that respect time
            zones — so you can collaborate across borders without sacrificing
            sleep.
          </p>

          <div className="mt-5 flex justify-center">
            <Link
              href="/"
              className="cursor-pointer inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground shadow-sm transition-colors hover:opacity-90"
            >
              Browse remote jobs
            </Link>
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-center gap-4 text-xs font-medium text-foreground/80">
            <div className="inline-flex items-center gap-1">
              <span>🌍</span>
              <span>Global-friendly teams</span>
            </div>
            <div className="inline-flex items-center gap-1">
              <span>⏰</span>
              <span>Async-first culture</span>
            </div>
            <div className="inline-flex items-center gap-1">
              <span>✨</span>
              <span>No 3 AM meetings</span>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

