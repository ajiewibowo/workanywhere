// app/tools/page.tsx
// Tools index page – lists all WA.pro tools

import type { Metadata } from "next";
import Link from "next/link";
import Script from "next/script";

export const metadata: Metadata = {
  title:
    "WorkAnywhere.pro Tools – Remote Career Tools by WorkAnywhere.pro",
  description:
    "Discover free remote career tools from WorkAnywhere.pro, including job title normalizer and resume keyword extractor.",
  alternates: {
    canonical: "https://www.workanywhere.pro/tools",
  },
  openGraph: {
    title:
      "WorkAnywhere.pro Tools – Remote Career Tools by WorkAnywhere.pro",
    description:
      "Use free web-based tools from WorkAnywhere.pro to improve your remote job search: normalize job titles, extract resume keywords, and more.",
    url: "https://www.workanywhere.pro/tools",
    type: "website",
  },
};

const resumeTools = [
  {
    slug: "job-title-normalizer",
    title: "Remote Job Title Normalizer",
    description:
      "Normalize any job title into a clean, canonical remote-friendly format for job search and ATS optimization.",
    icon: "🧹",
    categoryLabel: "ATS helper",
  },
  {
    slug: "resume-keyword-extractor",
    title: "AI Resume Keyword Extractor",
    description:
      "Paste your resume text and instantly extract relevant job-related keywords.",
    icon: "🧠",
    categoryLabel: "Resume optimizer",
  },
];

const remoteCalculators = [
  {
    slug: "remote-savings-calculator",
    title: "Remote Savings Calculator",
    description:
      "Calculate how much money you can save by working remotely versus working onsite. Compare monthly costs and see your potential yearly savings.",
    icon: "💰",
    categoryLabel: "Savings calculator",
  },
  {
    slug: "time-zone-overlap",
    title: "Time Zone Overlap Calculator",
    description:
      "Find the best meeting times for remote teams across different time zones. Calculate working hours overlap for better collaboration.",
    icon: "🌍",
    categoryLabel: "Time zone planner",
  },
  {
    slug: "remote-after-tax-income-calculator",
    title: "Remote After-Tax Income Calculator",
    description:
      "Estimate your take-home pay from remote jobs after taxes across countries and employment types.",
    icon: "💵",
    categoryLabel: "Income calculator",
  },
  {
    slug: "remote-job-offer-comparison",
    title: "Remote Job Offer Comparison Tool",
    description:
      "Compare 2–3 remote job offers side by side and see which one gives you the highest take-home pay after taxes.",
    icon: "⚖️",
    categoryLabel: "Income comparison",
  },
  {
    slug: "remote-hourly-to-salary-calculator",
    title: "Remote Hourly to Salary Calculator",
    description:
      "Convert hourly rates into annual and monthly salary estimates for remote jobs.",
    icon: "⏱️",
    categoryLabel: "Salary calculator",
  },
  {
    slug: "remote-salary-to-hourly-calculator",
    title: "Remote Salary to Hourly Calculator",
    description:
      "Convert annual salary into an equivalent hourly rate for remote work.",
    icon: "💲",
    categoryLabel: "Salary calculator",
  },
  {
    slug: "1099-generator",
    title: "1099 Generator",
    description:
      "Generate a printable 1099-NEC form preview for remote contractors and freelancers.",
    icon: "📄",
    categoryLabel: "Tax form",
  },
];

function ToolsFaqJsonLd() {
  const faqJsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: [
      {
        "@type": "Question",
        name: "What are WorkAnywhere.pro tools used for?",
        acceptedAnswer: {
          "@type": "Answer",
          text:
            "WorkAnywhere.pro tools are lightweight, web-based utilities that help you with remote job search and remote work. They include ATS-friendly job title normalization, resume keyword extraction, remote savings calculations, and time zone overlap planning for global teams.",
        },
      },
      {
        "@type": "Question",
        name: "Are the tools on WorkAnywhere.pro free to use?",
        acceptedAnswer: {
          "@type": "Answer",
          text:
            "Yes. All WorkAnywhere.pro tools are free to use in your browser with no login required. You can use them as often as you like to support your remote job search and day-to-day remote work.",
        },
      },
      {
        "@type": "Question",
        name: "Do I need an account to use WorkAnywhere.pro tools?",
        acceptedAnswer: {
          "@type": "Answer",
          text:
            "No account is required to use the tools on WorkAnywhere.pro. You can open any tool, use it instantly, and then continue browsing remote jobs or learning from our guides without signing up.",
        },
      },
    ],
  };

  return (
    <Script
      id="tools-faq-schema"
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }}
    />
  );
}

export default function ToolsIndexPage() {
  return (
    <>
      <ToolsFaqJsonLd />
      <main className="mx-auto flex w-full max-w-4xl flex-col gap-8 px-4 py-10">
        <section className="space-y-3">
          <p className="text-sm uppercase tracking-wide text-neutral-500">
            WorkAnywhere.pro Tools
          </p>
          <h1 className="text-3xl font-semibold tracking-tight">
            Remote Work Tools Suite
          </h1>
          <p className="text-base text-neutral-600 dark:text-neutral-400">
            Lightweight, web-based tools to help you search, apply, and stand out
            for remote jobs. No login required, built for makers, freelancers, and
            remote-first professionals.
          </p>
          <p className="mt-4 max-w-2xl text-sm text-neutral-600 dark:text-neutral-400">
            These tools are built to help you search smarter, write stronger resumes,
            and get more humane remote work — from ATS-friendly job titles to
            calculators that show your savings and time zone overlap.
          </p>
        </section>

        <div className="mt-10 space-y-10">
          {/* Section 1: ATS & Resume Tools */}
          <section>
            <h2 className="text-sm font-semibold text-neutral-500 dark:text-neutral-400">
              ATS &amp; Resume Tools
            </h2>
            <p className="mt-2 text-sm text-neutral-600 dark:text-neutral-400">
              Clean up your job titles and extract the right keywords so your
              resume and profiles work better with ATS and hiring managers.
            </p>

            <div className="mt-4 grid gap-4 md:grid-cols-2">
              {resumeTools.map((tool) => (
                <article
                  key={tool.slug}
                  className="group h-full rounded-xl border border-neutral-800/60 bg-neutral-900/60 shadow-sm transition hover:-translate-y-0.5 hover:border-neutral-800 hover:bg-neutral-900"
                >
                  <Link href={`/tools/${tool.slug}`} className="block h-full">
                    <div className="flex h-full flex-col gap-3 p-4">
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-neutral-800 text-lg">
                          {tool.icon}
                        </span>
                        <span className="rounded-full bg-neutral-800 px-2.5 py-0.5 text-xs font-medium text-neutral-400">
                          {tool.categoryLabel}
                        </span>
                      </div>

                      <div>
                        <h3 className="text-base font-semibold tracking-tight text-neutral-50 group-hover:underline underline-offset-2">
                          {tool.title}
                        </h3>
                        <p className="mt-2 text-sm text-neutral-300">
                          {tool.description}
                        </p>
                      </div>
                    </div>
                  </Link>
                </article>
              ))}
            </div>
          </section>

          {/* Section 2: Remote Work Calculators */}
          <section>
            <h2 className="text-sm font-semibold text-neutral-500 dark:text-neutral-400">
              Remote Work Calculators
            </h2>
            <p className="mt-2 text-sm text-neutral-600 dark:text-neutral-400">
              Understand the real impact of working remotely — from money you can
              save each year to time zone overlap with your global team.
            </p>

            <div className="mt-4 grid gap-4 md:grid-cols-2">
              {remoteCalculators.map((tool) => (
                <article
                  key={tool.slug}
                  className="group h-full rounded-xl border border-neutral-800/60 bg-neutral-900/60 shadow-sm transition hover:-translate-y-0.5 hover:border-neutral-800 hover:bg-neutral-900"
                >
                  <Link href={`/tools/${tool.slug}`} className="block h-full">
                    <div className="flex h-full flex-col gap-3 p-4">
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-neutral-800 text-lg">
                          {tool.icon}
                        </span>
                        <span className="rounded-full bg-neutral-800 px-2.5 py-0.5 text-xs font-medium text-neutral-400">
                          {tool.categoryLabel}
                        </span>
                      </div>

                      <div>
                        <h3 className="text-base font-semibold tracking-tight text-neutral-50 group-hover:underline underline-offset-2">
                          {tool.title}
                        </h3>
                        <p className="mt-2 text-sm text-neutral-300">
                          {tool.description}
                        </p>
                      </div>
                    </div>
                  </Link>
                </article>
              ))}
            </div>
          </section>
        </div>

        {/* FAQ Section */}
        <section className="mt-12 border-t border-neutral-200 pt-8 dark:border-neutral-800">
          <h2 className="text-sm font-semibold text-neutral-500 dark:text-neutral-400">
            Frequently asked questions
          </h2>
          <div className="mt-4 space-y-4 text-sm text-neutral-600 dark:text-neutral-400">
            <div>
              <p className="font-medium text-neutral-900 dark:text-neutral-100">
                What are these tools actually for?
              </p>
              <p className="mt-1">
                They are lightweight, browser-based tools built to support remote
                careers: normalizing job titles for ATS, extracting resume keywords,
                estimating how much you save by working remotely, and planning time
                zone overlap with your team.
              </p>
            </div>

            <div>
              <p className="font-medium text-neutral-900 dark:text-neutral-100">
                Do I need to create an account or log in?
              </p>
              <p className="mt-1">
                No. You can open any tool and use it straight away with no login and
                no signup. When you are ready, you can jump into remote job listings
                or our in-depth guides.
              </p>
            </div>

            <div>
              <p className="font-medium text-neutral-900 dark:text-neutral-100">
                Are these tools really free to use?
              </p>
              <p className="mt-1">
                Yes. All tools on WorkAnywhere.pro are free to use. Over time we may
                add more advanced features, but the core tools for search, resumes,
                and remote work planning will stay accessible.
              </p>
            </div>
          </div>
        </section>

        <section className="space-y-2 border-t border-neutral-200 pt-4 text-sm text-neutral-600 dark:border-neutral-800 dark:text-neutral-400">
          <p className="font-medium text-neutral-900 dark:text-neutral-100">
            Continue with WorkAnywhere.pro
          </p>
          <div className="flex flex-wrap gap-3">
            <Link
              href="/remote-jobs"
              className="text-neutral-700 underline-offset-2 hover:underline dark:text-neutral-100"
            >
              Browse all remote jobs →
            </Link>
            <Link
              href="/about"
              className="text-neutral-700 underline-offset-2 hover:underline dark:text-neutral-100"
            >
              Learn about WorkAnywhere.pro →
            </Link>
          </div>
        </section>
      </main>
    </>
  );
}
