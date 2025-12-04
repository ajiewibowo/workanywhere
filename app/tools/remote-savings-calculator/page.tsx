import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Globe2, Sparkles, Clock } from "lucide-react";
import { RemoteSavingsCalculator } from "@/app/components/tools/remote-savings-calculator";
import { buildCanonical } from "@/lib/seo";
import { softwareApplicationSchema } from "@/lib/tools/schema/software-application";
import { remoteSavingsCalculatorHowToSchema } from "@/lib/tools/schema/howto";
import { ToolCtaSection } from "@/lib/tools/components/ToolCtaSection";
import { RecommendedJobsSection } from "@/lib/tools/components/RecommendedJobsSection";
import { getRecommendedJobs, type ToolCtaContext } from "@/lib/programmatic/job-recommendations";

export const metadata: Metadata = {
  title: "Remote Savings Calculator – WorkAnywhere.pro",
  description:
    "See how much time, money, and CO₂ you save every year by working remotely. A simple tool for remote workers from WorkAnywhere.pro.",
  alternates: {
    canonical: buildCanonical("/tools/remote-savings-calculator"),
  },
  openGraph: {
    title: "Remote Savings Calculator – WorkAnywhere.pro",
    description:
      "Calculate how much money you can save by working remotely versus working onsite. Compare monthly costs and see your potential yearly savings.",
    url: "https://www.workanywhere.pro/tools/remote-savings-calculator",
    type: "website",
  },
  twitter: {
    title: "Remote Savings Calculator – WorkAnywhere.pro",
    description:
      "Calculate your remote work savings. See how much you can save monthly and yearly by working remotely.",
  },
};

export default async function RemoteSavingsCalculatorPage() {
  const softwareSchema = softwareApplicationSchema({
    name: "Remote Savings Calculator",
    description:
      "Calculate how much money you can save by working remotely versus working onsite. Compare monthly costs and see your potential yearly savings.",
    slug: "remote-savings-calculator",
  });

  const howToSchema = remoteSavingsCalculatorHowToSchema();

  const ctaContext: ToolCtaContext = {
    type: 'remote_savings_calculator',
    title: 'Remote Savings Calculator',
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
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(howToSchema),
        }}
      />
      <div className="space-y-3 mb-8">
        <h1 className="text-2xl font-semibold tracking-tight md:text-3xl">
          Remote Savings Calculator
        </h1>
        <p className="max-w-2xl text-sm text-muted-foreground md:text-base">
          See how much <strong>time</strong>, <strong>money</strong>, and{" "}
          <strong>energy</strong> you save every year by working remotely — compared
          to your daily commute.
        </p>
      </div>
      <RemoteSavingsCalculator />

      <ToolCtaSection context={ctaContext} />

      <RecommendedJobsSection jobs={recommendedJobs} />

      {/* Educational section */}
      <section className="mt-12 space-y-8 md:mt-16">
        {/* 3-column explanation */}
        <div className="grid gap-6 rounded-2xl border border-border bg-card/60 p-6 md:grid-cols-3 md:p-8">
          <div className="space-y-2">
            <h2 className="text-sm font-semibold tracking-tight">
              Time freedom
            </h2>
            <p className="text-sm text-muted-foreground">
              Hours you used to spend in traffic are now yours — for deep work, rest, or people you care about.
            </p>
          </div>
          <div className="space-y-2">
            <h2 className="text-sm font-semibold tracking-tight">
              Personal savings
            </h2>
            <p className="text-sm text-muted-foreground">
              Remote work cuts gas, parking, eating out, and "office clothes" — money you can put where it actually matters.
            </p>
          </div>
          <div className="space-y-2">
            <h2 className="text-sm font-semibold tracking-tight">
              Lighter footprint
            </h2>
            <p className="text-sm text-muted-foreground">
              Fewer commutes, fewer emissions. Working from anywhere helps both your planet and your peace of mind.
            </p>
          </div>
        </div>

        {/* Gradient CTA */}
        <div className="rounded-2xl border border-emerald-500/30 bg-gradient-to-r from-emerald-500/15 via-emerald-400/10 to-teal-500/20 p-6 text-center md:p-8">
          <h2 className="text-lg font-semibold tracking-tight md:text-2xl">
            Ready to trade your commute for freedom?
          </h2>
          <p className="mt-3 text-sm text-muted-foreground md:text-base">
            WorkAnywhere.pro helps you find real remote roles from global companies — so you can build your career without borders.
          </p>

          <div className="mt-5 flex justify-center">
            <Link
              href="/"
              className="cursor-pointer inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground shadow-sm transition-colors hover:opacity-90"
            >
              Browse remote jobs
              <ArrowRight className="ml-2 h-4 w-4" />
            </Link>
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-center gap-4 text-xs font-medium text-foreground/80">
            <div className="inline-flex items-center gap-1">
              <Globe2 className="h-3.5 w-3.5" />
              <span>Global-friendly roles</span>
            </div>
            <div className="inline-flex items-center gap-1">
              <Sparkles className="h-3.5 w-3.5" />
              <span>Curated, not scraped</span>
            </div>
            <div className="inline-flex items-center gap-1">
              <Clock className="h-3.5 w-3.5" />
              <span>New jobs every week</span>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

