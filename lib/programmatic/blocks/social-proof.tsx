import React from "react";

type SocialMetric = {
  id: string;
  label: string;
  value: string;
  helper?: string;
};

type SocialProofBlockProps = {
  title?: string;
  subtitle?: string;
  metrics?: SocialMetric[];
  className?: string;
};

const DEFAULT_SOCIAL_METRICS: SocialMetric[] = [
  {
    id: "monthly-visitors",
    label: "Monthly Visitors",
    value: "1,000+",
    helper: "Early traffic from AI + SEO",
  },
  {
    id: "active-jobs",
    label: "Active Remote Jobs",
    value: "8,000+",
    helper: "Curated from ATS & company boards",
  },
  {
    id: "companies-indexed",
    label: "Remote-First Companies",
    value: "1,700+",
    helper: "Growing global remote ecosystem",
  },
  {
    id: "ai-powered",
    label: "AI-Powered Ranking",
    value: "100%",
    helper: "Semantic matching for remote roles",
  },
];

function classNames(...classes: Array<string | false | null | undefined>) {
  return classes.filter(Boolean).join(" ");
}

export function SocialProofBlock(props: SocialProofBlockProps) {
  const {
    title = "Trusted by remote workers and modern teams worldwide",
    subtitle = "WorkAnywhere.pro combines ATS sync, programmatic SEO, and AI-powered ranking to keep remote jobs fresh, relevant, and easy to discover.",
    metrics = DEFAULT_SOCIAL_METRICS,
    className,
  } = props;

  if (!metrics || metrics.length === 0) {
    return null;
  }

  return (
    <section
      aria-labelledby="social-proof-heading"
      className={classNames(
        "w-full rounded-2xl border border-neutral-800/60 bg-neutral-950/60 px-6 py-8 shadow-sm ring-1 ring-neutral-900/80",
        "sm:px-8 sm:py-10 lg:px-10 lg:py-12",
        className
      )}
    >
      <div className="mx-auto flex max-w-5xl flex-col gap-6 lg:flex-row lg:items-center lg:justify-between lg:gap-10">
        <div className="max-w-xl space-y-3">
          <h2
            id="social-proof-heading"
            className="text-base font-semibold uppercase tracking-wide text-emerald-400"
          >
            Social Proof
          </h2>
          <p className="text-xl font-semibold text-neutral-50 sm:text-2xl">
            {title}
          </p>
          <p className="text-sm leading-relaxed text-neutral-400 sm:text-[0.95rem]">
            {subtitle}
          </p>
        </div>

        <dl className="flex flex-wrap gap-4 sm:gap-6 w-full">
          {metrics.map((metric) => (
            <div
              key={metric.id}
              className="flex flex-col justify-start rounded-xl border border-neutral-800/80 bg-neutral-950/80 px-4 py-3 flex-1 min-w-[180px] max-w-[240px]"
            >
              <dt className="text-[0.78rem] font-medium uppercase tracking-wide text-neutral-400">
                {metric.label}
              </dt>
              <dd className="text-lg font-semibold text-neutral-50 sm:text-xl">
                {metric.value}
              </dd>
              {metric.helper ? (
                <p className="text-[0.75rem] leading-snug text-neutral-500 mt-1">
                  {metric.helper}
                </p>
              ) : null}
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}

// Optional: helper if you ever want to reuse default metrics elsewhere
export { DEFAULT_SOCIAL_METRICS };
