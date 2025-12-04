import type { Metadata } from "next";
import React from "react";
import Link from "next/link";
import { SocialProofBlock } from "@/lib/programmatic/blocks/social-proof";

export async function generateMetadata(): Promise<Metadata> {
  const title = "How WorkAnywhere.pro Works – Remote Careers Engine Pipeline";
  const description =
    "Understand how WorkAnywhere.pro discovers, normalizes, enriches, and ranks remote jobs using ATS sync, programmatic SEO, and AI-powered relevance matching for remote-first professionals.";
  const canonicalUrl = "https://www.workanywhere.pro/how-it-works";

  return {
    title,
    description,
    alternates: {
      canonical: canonicalUrl,
    },
    openGraph: {
      title,
      description,
      url: canonicalUrl,
      siteName: "WorkAnywhere.pro",
      locale: "en_US",
      type: "website",
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
    },
  };
}

export default function HowItWorksPage() {
  const breadcrumbSchema = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    "itemListElement": [
      {
        "@type": "ListItem",
        "position": 1,
        "name": "Home",
        "item": "https://www.workanywhere.pro/"
      },
      {
        "@type": "ListItem",
        "position": 2,
        "name": "How It Works",
        "item": "https://www.workanywhere.pro/how-it-works"
      }
    ]
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }}
      />
      <main className="mx-auto max-w-5xl px-6 py-10 sm:py-12 lg:py-16 space-y-12">
        {/* Hero */}
        <section className="space-y-4">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-emerald-400">
          How it works
        </p>
        <h1 className="text-3xl font-semibold tracking-tight text-neutral-50 sm:text-4xl lg:text-[2.6rem]">
          How WorkAnywhere.pro works behind the scenes
        </h1>
        <p className="max-w-3xl text-sm leading-relaxed text-neutral-400 sm:text-[0.95rem]">
          WorkAnywhere.pro is built like a remote careers engine, not a classic
          job board. Under the hood, a set of focused pipelines continuously
          discovers, normalizes, enriches, and ranks remote jobs so that the
          pages you see stay fresh, structured, and useful for deep-work-first
          professionals.
        </p>
      </section>

      {/* High-level overview */}
      <section className="space-y-4">
        <h2 className="text-xl font-semibold text-neutral-50 sm:text-2xl">
          The high-level flow
        </h2>
        <p className="max-w-3xl text-sm leading-relaxed text-neutral-400 sm:text-[0.95rem]">
          At a high level, WorkAnywhere.pro runs a loop that looks like this:
        </p>
        <ol className="space-y-3 rounded-2xl border border-neutral-800/70 bg-neutral-950/70 p-4 text-sm text-neutral-300 sm:text-[0.95rem]">
          <li>
            <span className="font-semibold text-emerald-300">1.</span> Discover
            remote roles from ATS and company career pages.
          </li>
          <li>
            <span className="font-semibold text-emerald-300">2.</span> Clean and
            normalize the data into a consistent internal format.
          </li>
          <li>
            <span className="font-semibold text-emerald-300">3.</span> Enrich
            each job with skills, tech stacks, and semantic signals.
          </li>
          <li>
            <span className="font-semibold text-emerald-300">4.</span> Group
            and rank jobs into programmatic role and category pages.
          </li>
          <li>
            <span className="font-semibold text-emerald-300">5.</span> Remove
            stale or closed roles and refresh the listings regularly.
          </li>
        </ol>
      </section>

      {/* Step 1: Ingestion */}
      <section className="space-y-3">
        <h2 className="text-xl font-semibold text-neutral-50 sm:text-2xl">
          1. ATS & company page ingestion
        </h2>
        <p className="max-w-3xl text-sm leading-relaxed text-neutral-400 sm:text-[0.95rem]">
          WorkAnywhere.pro prioritizes fetching jobs directly from applicant
          tracking systems (ATS) and company career pages. This reduces
          duplicates and outdated roles and keeps the data closer to the source.
        </p>
        <div className="grid gap-4 md:grid-cols-2">
          <div className="rounded-xl border border-neutral-800/70 bg-neutral-950/70 p-4">
            <h3 className="text-sm font-semibold text-neutral-100">
              Remote-aware discovery
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-neutral-400">
              The ingestion layer is tuned to look specifically for remote,
              hybrid, and distributed roles. Non-remote noise is filtered out as
              early as possible, so the downstream system focuses only on
              relevant jobs.
            </p>
          </div>
          <div className="rounded-xl border border-neutral-800/70 bg-neutral-950/70 p-4">
            <h3 className="text-sm font-semibold text-neutral-100">
              Structured, not scraped chaos
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-neutral-400">
              Whenever possible, the pipeline integrates with structured feeds
              from ATS and clean job pages. This gives more reliable fields for
              title, location, salary, and requirements—critical for matching.
            </p>
          </div>
        </div>
      </section>

      {/* Step 2: Normalization */}
      <section className="space-y-3">
        <h2 className="text-xl font-semibold text-neutral-50 sm:text-2xl">
          2. Normalization into a single internal format
        </h2>
        <p className="max-w-3xl text-sm leading-relaxed text-neutral-400 sm:text-[0.95rem]">
          Different companies describe roles in very different ways. To make
          them comparable, WorkAnywhere.pro normalizes job data into a single,
          opinionated internal schema.
        </p>
        <ul className="list-disc space-y-2 pl-5 text-sm text-neutral-400 sm:text-[0.95rem]">
          <li>Standardized role titles and seniority bands.</li>
          <li>Clean remote location fields and time zone hints.</li>
          <li>Consistent employment type (full-time, contract, etc.).</li>
          <li>Separation of company facts vs. job-specific details.</li>
        </ul>
      </section>

      {/* Step 3: Enrichment */}
      <section className="space-y-3">
        <h2 className="text-xl font-semibold text-neutral-50 sm:text-2xl">
          3. AI-powered enrichment: skills, stacks, and signals
        </h2>
        <p className="max-w-3xl text-sm leading-relaxed text-neutral-400 sm:text-[0.95rem]">
          After normalization, jobs are enriched with additional signals so
          WorkAnywhere.pro can rank and group them more intelligently.
        </p>
        <div className="grid gap-4 md:grid-cols-3">
          <div className="rounded-xl border border-neutral-800/70 bg-neutral-950/70 p-4">
            <h3 className="text-sm font-semibold text-neutral-100">
              Skill extraction
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-neutral-400">
              The text of each job is parsed to extract core skills and
              responsibilities. These signals help connect roles to the right
              role pages and categories.
            </p>
          </div>
          <div className="rounded-xl border border-neutral-800/70 bg-neutral-950/70 p-4">
            <h3 className="text-sm font-semibold text-neutral-100">
              Tech stack understanding
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-neutral-400">
              For technical roles, the pipeline infers the tech stack—languages,
              frameworks, tools—so engineers can quickly see whether a job fits
              their experience.
            </p>
          </div>
          <div className="rounded-xl border border-neutral-800/70 bg-neutral-950/70 p-4">
            <h3 className="text-sm font-semibold text-neutral-100">
              Semantic embeddings
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-neutral-400">
              Jobs are mapped into vector space using embeddings. This allows
              WorkAnywhere.pro to group and rank roles not just by keywords,
              but by meaning and intent.
            </p>
          </div>
        </div>
      </section>

      {/* Step 4: Programmatic role & category pages */}
      <section className="space-y-3">
        <h2 className="text-xl font-semibold text-neutral-50 sm:text-2xl">
          4. Programmatic role and category pages
        </h2>
        <p className="max-w-3xl text-sm leading-relaxed text-neutral-400 sm:text-[0.95rem]">
          Once jobs are enriched, they are grouped into opinionated role and
          category pages. Each page is designed to act as a &ldquo;hub&rdquo; for a specific
          type of remote work.
        </p>
        <div className="grid gap-4 md:grid-cols-2">
          <div className="rounded-xl border border-neutral-800/70 bg-neutral-950/70 p-4">
            <h3 className="text-sm font-semibold text-neutral-100">
              Role-centric view
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-neutral-400">
              Instead of searching through everything, you can land directly on
              pages for remote engineers, designers, marketers, customer
              support, and more—each tuned with copy, insights, and jobs that
              match that role.
            </p>
          </div>
          <div className="rounded-xl border border-neutral-800/70 bg-neutral-950/70 p-4">
            <h3 className="text-sm font-semibold text-neutral-100">
              Structured for SEO and LLMs
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-neutral-400">
              These pages include structured data, breadcrumbs, and FAQ blocks
              so search engines and large language models can understand and
              explain them more reliably.
            </p>
          </div>
        </div>
      </section>

      {/* Step 5: Refresh & cleanup */}
      <section className="space-y-3">
        <h2 className="text-xl font-semibold text-neutral-50 sm:text-2xl">
          5. Continuous refresh and cleanup
        </h2>
        <p className="max-w-3xl text-sm leading-relaxed text-neutral-400 sm:text-[0.95rem]">
          Remote job markets move fast. WorkAnywhere.pro regularly re-runs its
          pipelines to keep the dataset healthy:
        </p>
        <ul className="list-disc space-y-2 pl-5 text-sm text-neutral-400 sm:text-[0.95rem]">
          <li>Pull in newly opened remote roles.</li>
          <li>Drop jobs that are no longer live or visible.</li>
          <li>Update company and stack information when it changes.</li>
          <li>
            Recompute rankings as new jobs and signals are added to the system.
          </li>
        </ul>
        <p className="max-w-3xl text-sm leading-relaxed text-neutral-400 sm:text-[0.95rem]">
          Ready to see it in action? Browse{" "}
          <Link href="/remote-jobs/software-engineer" className="text-emerald-300 hover:text-emerald-200 underline">
            remote software engineer roles
          </Link>{" "}
          or explore{" "}
          <Link href="/remote-jobs" className="text-emerald-300 hover:text-emerald-200 underline">
            all remote job categories
          </Link>.
        </p>
      </section>

      {/* Pipeline diagram */}
      <section className="space-y-4 rounded-2xl border border-neutral-800/70 bg-neutral-950/70 p-4 sm:p-5">
        <h2 className="text-sm font-semibold text-neutral-100 sm:text-[0.95rem]">
          Pipeline at a glance
        </h2>
        <p className="text-xs text-neutral-400 sm:text-[0.8rem]">
          A minimal overview of the WorkAnywhere.pro pipeline flow.
        </p>

        <div className="mt-3 w-full overflow-hidden rounded-xl bg-neutral-900/70 p-4 text-center text-[0.8rem] text-neutral-300 sm:text-[0.85rem]">
          Ingest → Normalize → Enrich → Organize → Refresh
        </div>
      </section>

      <section className="pt-20">
        <SocialProofBlock
          title="A remote careers engine that keeps improving over time"
          subtitle="As more companies, roles, and skills flow through the pipeline, WorkAnywhere.pro becomes a richer map of remote opportunities for people who care about calm, focused work."
        />
      </section>

      {/* Explore next */}
      <section className="space-y-3 border-t border-neutral-900/80 pt-8">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-neutral-500">
          Explore next
        </p>
        <div className="flex flex-wrap gap-3 text-sm text-emerald-300/90">
          <Link
            href="/about"
            className="rounded-full border border-emerald-500/30 px-3 py-1 text-xs sm:text-[0.8rem] hover:bg-emerald-500/10 transition"
          >
            What is WorkAnywhere.pro?
          </Link>
          <Link
            href="/remote-jobs/developer"
            className="rounded-full border border-emerald-500/30 px-3 py-1 text-xs sm:text-[0.8rem] hover:bg-emerald-500/10 transition"
          >
            Remote developer roles
          </Link>
          <Link
            href="/remote-jobs/design-creative"
            className="rounded-full border border-emerald-500/30 px-3 py-1 text-xs sm:text-[0.8rem] hover:bg-emerald-500/10 transition"
          >
            Remote design roles
          </Link>
          <Link
            href="/remote-jobs/marketing"
            className="rounded-full border border-emerald-500/30 px-3 py-1 text-xs sm:text-[0.8rem] hover:bg-emerald-500/10 transition"
          >
            Remote marketing roles
          </Link>
        </div>
      </section>
    </main>
    </>
  );
}
