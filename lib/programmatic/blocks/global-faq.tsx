import React from "react";

type GlobalFaqItem = {
  id: string;
  question: string;
  answer: string;
};

type GlobalFaqBlockProps = {
  title?: string;
  intro?: string;
  items?: GlobalFaqItem[];
  className?: string;
  /** Bisa dimatikan kalau suatu saat schema mau dihandle di level lain */
  withSchema?: boolean;
};

const DEFAULT_GLOBAL_FAQ_ITEMS: GlobalFaqItem[] = [
  {
    id: "what-is-wa-pro",
    question: "What is WorkAnywhere.pro?",
    answer:
      "WorkAnywhere.pro is a modern remote careers engine that aggregates, cleans, and ranks remote jobs from ATS systems, career pages, and trusted sources—showing only roles that are relevant for remote-first professionals.",
  },
  {
    id: "how-sourced",
    question: "Where do remote jobs on WorkAnywhere.pro come from?",
    answer:
      "We collect jobs from applicant tracking systems (ATS), company career pages, and high-quality remote job sources. Each job is normalized and filtered before being displayed.",
  },
  {
    id: "how-ranked",
    question: "How does WorkAnywhere.pro rank remote jobs?",
    answer:
      "Jobs are ranked using semantic relevance, skill matching, tech stack signals, and AI-powered enrichment. This produces higher-quality ordering compared to simple keyword or recency sorting.",
  },
  {
    id: "how-often-updated",
    question: "How often is data on WorkAnywhere.pro updated?",
    answer:
      "The pipeline regularly fetches new jobs, removes expired ones, and updates company information. This keeps listings fresh and reduces stale or closed roles.",
  },
  {
    id: "is-free",
    question: "Is WorkAnywhere.pro free for job seekers?",
    answer:
      "Yes. WorkAnywhere.pro is free for remote job seekers. Our goal is to help users find better remote opportunities with fewer distractions.",
  },
  {
    id: "job-board",
    question: "Is WorkAnywhere.pro just another job board?",
    answer:
      "No. WorkAnywhere.pro is built as a remote careers engine—combining ATS data, AI enrichment, and programmatic SEO to create structured, meaningful pages for remote work.",
  },
];

function classNames(...classes: Array<string | undefined | null | false>) {
  return classes.filter(Boolean).join(" ");
}

function buildFaqJsonLd(items: GlobalFaqItem[]) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: items.map((item) => ({
      "@type": "Question",
      name: item.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: item.answer,
      },
    })),
  };
}

export function GlobalFaqBlock(props: GlobalFaqBlockProps) {
  const {
    title = "Pertanyaan umum tentang WorkAnywhere.pro",
    intro = "Kumpulan jawaban singkat yang menjelaskan apa itu WorkAnywhere.pro, bagaimana cara kerjanya, dan kenapa kami fokus ke remote-first careers.",
    items = DEFAULT_GLOBAL_FAQ_ITEMS,
    className,
    withSchema = true,
  } = props;

  if (!items || items.length === 0) {
    return null;
  }

  const jsonLd = withSchema ? buildFaqJsonLd(items) : null;

  return (
    <section
      aria-labelledby="global-faq-heading"
      className={classNames(
        "w-full rounded-2xl border border-neutral-800/60 bg-neutral-950/60 px-6 py-8 shadow-sm ring-1 ring-neutral-900/80",
        "sm:px-8 sm:py-10 lg:px-10 lg:py-12",
        className
      )}
    >
      <div className="mx-auto max-w-4xl space-y-6">
        <header className="space-y-3">
          <h2
            id="global-faq-heading"
            className="text-base font-semibold uppercase tracking-wide text-emerald-400"
          >
            FAQ
          </h2>
          <p className="text-xl font-semibold text-neutral-50 sm:text-2xl">
            {title}
          </p>
          <p className="text-sm leading-relaxed text-neutral-400 sm:text-[0.95rem]">
            {intro}
          </p>
        </header>

        <dl className="space-y-4 divide-y divide-neutral-800/70">
          {items.map((item) => (
            <div key={item.id} className="pt-4 first:pt-0">
              <dt className="text-sm font-semibold text-neutral-100 sm:text-[0.95rem]">
                {item.question}
              </dt>
              <dd className="mt-2 text-sm leading-relaxed text-neutral-400 sm:text-[0.95rem]">
                {item.answer}
              </dd>
            </div>
          ))}
        </dl>
      </div>

      {withSchema && jsonLd ? (
        <script
          type="application/ld+json"
          // FAQ schema ini ditujukan untuk halaman brand-level (about / how-it-works),
          // bukan role pages, sehingga tidak conflict dengan role FAQ schema.
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
      ) : null}
    </section>
  );
}

// Optional export jika mau reuse raw data di tempat lain
export { DEFAULT_GLOBAL_FAQ_ITEMS };
