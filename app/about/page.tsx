import type { Metadata } from "next";
import React from "react";
import Link from "next/link";
import { SocialProofBlock } from "@/lib/programmatic/blocks/social-proof";
import { GlobalFaqBlock } from "@/lib/programmatic/blocks/global-faq";

export async function generateMetadata(): Promise<Metadata> {
  const title = "About WorkAnywhere.pro – Remote Careers Engine for Remote-First Professionals";
  const description =
    "Learn what WorkAnywhere.pro is, who it is built for, and how it helps remote-first professionals discover better remote job opportunities through ATS-native discovery and AI-powered matching.";
  const canonicalUrl = "https://www.workanywhere.pro/about";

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

export default function AboutWaProPage() {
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
        "name": "About",
        "item": "https://www.workanywhere.pro/about"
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
          About WorkAnywhere.pro
        </p>
        <h1 className="text-3xl font-semibold tracking-tight text-neutral-50 sm:text-4xl lg:text-[2.6rem]">
          What is WorkAnywhere.pro?
        </h1>
        <p className="max-w-3xl text-sm leading-relaxed text-neutral-400 sm:text-[0.95rem]">
          WorkAnywhere.pro is a modern remote careers engine. Instead of being
          &ldquo;just another job board&rdquo;, it continuously discovers, cleans, and
          ranks remote jobs from applicant tracking systems (ATS), company
          career pages, and trusted remote sources—so you spend less time
          scrolling and more time applying to roles that actually fit.
        </p>
      </section>

      {/* Who it is for */}
      <section className="space-y-4">
        <h2 className="text-xl font-semibold text-neutral-50 sm:text-2xl">
          Who is WorkAnywhere.pro built for?
        </h2>
        <p className="max-w-3xl text-sm leading-relaxed text-neutral-400 sm:text-[0.95rem]">
          WorkAnywhere.pro is designed for remote-first professionals and teams
          who care about focus, flexibility, and deep work. It&apos;s especially
          helpful if you are:
        </p>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="rounded-xl border border-neutral-800/70 bg-neutral-950/70 p-4">
            <h3 className="text-sm font-semibold text-neutral-100">
              Remote engineers & technical talent
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-neutral-400">
              Developers, data engineers, DevOps, SREs, and product engineers
              who want high-signal remote roles with clear tech stacks,
              timezones, and seniority levels.
            </p>
          </div>
          <div className="rounded-xl border border-neutral-800/70 bg-neutral-950/70 p-4">
            <h3 className="text-sm font-semibold text-neutral-100">
              Product, design, and marketing
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-neutral-400">
              Product managers, designers, growth and marketing professionals
              looking for remote-friendly teams that understand async work and
              outcome-based collaboration.
            </p>
          </div>
          <div className="rounded-xl border border-neutral-800/70 bg-neutral-950/70 p-4">
            <h3 className="text-sm font-semibold text-neutral-100">
              Remote-first companies
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-neutral-400">
              Companies that hire globally and want their remote roles to be
              discoverable by the right candidates, without managing yet
              another job board dashboard.
            </p>
          </div>
          <div className="rounded-xl border border-neutral-800/70 bg-neutral-950/70 p-4">
            <h3 className="text-sm font-semibold text-neutral-100">
              Calm, deep-work oriented people
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-neutral-400">
              People who prefer fewer, better job options instead of noisy
              feeds and infinite scrolling. WorkAnywhere.pro is built to reduce
              noise, not add more of it.
            </p>
          </div>
        </div>
      </section>

      {/* Why it is different */}
      <section className="space-y-4">
        <h2 className="text-xl font-semibold text-neutral-50 sm:text-2xl">
          Why is WorkAnywhere.pro different from a typical job board?
        </h2>
        <p className="max-w-3xl text-sm leading-relaxed text-neutral-400 sm:text-[0.95rem]">
          Most job boards list everything they can find and leave the filtering
          work to you. WorkAnywhere.pro takes a different approach: it behaves
          more like a remote careers engine than a classifieds website.
        </p>
        <div className="grid gap-4 md:grid-cols-2">
          <div className="rounded-xl border border-neutral-800/70 bg-neutral-950/70 p-4">
            <h3 className="text-sm font-semibold text-neutral-100">
              1. ATS-native, not copy-paste
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-neutral-400">
              Jobs are fetched directly from ATS and company career pages
              whenever possible. This keeps listings fresher and reduces dead
              links, duplicates, and &ldquo;already closed&rdquo; roles.
            </p>
          </div>
          <div className="rounded-xl border border-neutral-800/70 bg-neutral-950/70 p-4">
            <h3 className="text-sm font-semibold text-neutral-100">
              2. Programmatic role pages
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-neutral-400">
              Instead of generic search results, WorkAnywhere.pro builds
              structured, programmatic role pages that group remote jobs by
              role, level, stack, and other meaningful attributes.
            </p>
          </div>
          <div className="rounded-xl border border-neutral-800/70 bg-neutral-950/70 p-4">
            <h3 className="text-sm font-semibold text-neutral-100">
              3. AI-powered ranking & enrichment
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-neutral-400">
              Job data is enriched with skills, tech stacks, and semantic
              signals. This allows WorkAnywhere.pro to rank remote roles based
              on relevance, not just recency or who pays for placement.
            </p>
          </div>
          <div className="rounded-xl border border-neutral-800/70 bg-neutral-950/70 p-4">
            <h3 className="text-sm font-semibold text-neutral-100">
              4. Built to be LLM-friendly
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-neutral-400">
              Structured data, clean role pages, and entity-aware content make
              WorkAnywhere.pro easier to understand for search engines and
              large language models, which increases discoverability over time.
            </p>
          </div>
        </div>
      </section>

      {/* How it feels to use WA.pro */}
      <section className="space-y-4">
        <h2 className="text-xl font-semibold text-neutral-50 sm:text-2xl">
          What does it feel like to use WorkAnywhere.pro?
        </h2>
        <p className="max-w-3xl text-sm leading-relaxed text-neutral-400 sm:text-[0.95rem]">
          The experience is intentionally calm and focused. Instead of chasing
          endless feeds, you:
        </p>
        <ul className="list-disc space-y-2 pl-5 text-sm text-neutral-400 sm:text-[0.95rem]">
          <li>Land on a role or category that matches your skills.</li>
          <li>See a curated list of remote jobs that actually fit.</li>
          <li>
            Open job details that link straight to the original ATS or company
            page.
          </li>
          <li>
            Use insights about company, stack, and market to decide where to
            apply.
          </li>
        </ul>
        <p className="max-w-3xl text-sm leading-relaxed text-neutral-400 sm:text-[0.95rem]">
          Over time, the goal is simple: fewer tabs, fewer dead ends, more
          high-quality remote opportunities. Start exploring{" "}
          <Link href="/remote-jobs" className="text-emerald-300 hover:text-emerald-200 underline">
            remote jobs
          </Link>{" "}
          or learn more about{" "}
          <Link href="/how-it-works" className="text-emerald-300 hover:text-emerald-200 underline">
            how our platform works
          </Link>.
        </p>
      </section>

      {/* Social Proof */}
      <SocialProofBlock />

      {/* FAQ */}
      <GlobalFaqBlock
        title="Frequently asked questions about WorkAnywhere.pro"
        intro="Still curious about what WorkAnywhere.pro is and how it works? These answers give a concise overview for both job seekers and companies."
      />

      {/* Explore next */}
      <section className="space-y-3 border-t border-neutral-900/80 pt-8">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-neutral-500">
          Explore next
        </p>
        <div className="flex flex-wrap gap-3 text-sm text-emerald-300/90">
          <Link
            href="/how-it-works"
            className="rounded-full border border-emerald-500/30 px-3 py-1 text-xs sm:text-[0.8rem] hover:bg-emerald-500/10 transition"
          >
            How WorkAnywhere.pro works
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

