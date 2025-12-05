// lib/programmatic/templates/role-blocks.tsx

import type { Keyword } from "@/lib/programmatic/data/keywords";

type KeywordProps = {
  keyword: Keyword;
};

export function GettingStartedBlock({ keyword }: KeywordProps) {
  if (!keyword.getting_started?.length) return null;

  return (
    <section className="mt-12 space-y-4">
      <h2 className="text-sm font-semibold tracking-[0.16em] text-zinc-500 dark:text-zinc-400 uppercase">
        How to Get Started
      </h2>
      <div className="space-y-2 text-sm leading-relaxed text-zinc-800 dark:text-zinc-200">
        {keyword.getting_started.map((line, idx) => (
          <p key={idx}>{line}</p>
        ))}
      </div>
    </section>
  );
}

export function SkillsBlock({ keyword }: KeywordProps) {
  if (!keyword.core_skills?.length) return null;

  return (
    <section className="mt-12 space-y-4">
      <h2 className="text-sm font-semibold tracking-[0.16em] text-zinc-500 dark:text-zinc-400 uppercase">
        Core Skills to Focus On
      </h2>
      <ul className="grid gap-2 text-sm md:grid-cols-2">
        {keyword.core_skills.map((skill, idx) => (
          <li
            key={idx}
            className="flex items-center rounded-md border border-zinc-200 bg-zinc-50 px-3 py-2 text-zinc-800 dark:border-zinc-800/70 dark:bg-zinc-900/60 dark:text-zinc-100"
          >
            {skill}
          </li>
        ))}
      </ul>
    </section>
  );
}

export function TitlesBlock({ keyword }: KeywordProps) {
  if (!keyword.typical_titles?.length) return null;

  return (
    <section className="mt-12 space-y-4">
      <h2 className="text-sm font-semibold tracking-[0.16em] text-zinc-500 dark:text-zinc-400 uppercase">
        Typical Remote Job Titles
      </h2>
      <ul className="flex flex-wrap gap-2 text-sm">
        {keyword.typical_titles.map((title, idx) => (
          <li
            key={idx}
            className="rounded-full border border-zinc-200 bg-zinc-50 px-3 py-1 text-zinc-800 dark:border-zinc-800/70 dark:bg-zinc-900/70 dark:text-zinc-100"
          >
            {title}
          </li>
        ))}
      </ul>
    </section>
  );
}

export function SubqueryAnswerBlock({ keyword }: KeywordProps) {
  if (!keyword.ai_subqueries?.length || !keyword.faq_answers?.length) {
    return null;
  }

  const items = keyword.ai_subqueries
    .slice(0, keyword.faq_answers.length)
    .map((question, idx) => ({
      question,
      answer: keyword.faq_answers[idx],
    }));

  if (!items.length) return null;

  return (
    <section className="mt-12 space-y-4">
      <h2 className="text-sm font-semibold tracking-[0.16em] text-zinc-500 dark:text-zinc-400 uppercase">
        Quick Answers to Key Questions
      </h2>
      <div className="space-y-4">
        {items.map((item, idx) => (
          <article
            key={idx}
            className="rounded-lg border border-zinc-200 bg-zinc-50 p-4 dark:border-zinc-800/70 dark:bg-zinc-900/60"
          >
            <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
              {item.question}
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-zinc-700 dark:text-zinc-300">
              {item.answer}
            </p>
          </article>
        ))}
      </div>
    </section>
  );
}

type FreshnessProps = {
  updatedAt?: string; // ISO date string
};

export function FreshnessBlock({ updatedAt }: FreshnessProps) {
  const label = updatedAt ?? new Date().toISOString().slice(0, 10);

  return (
    <section className="mt-16 border-t border-zinc-200 pt-6 text-xs text-zinc-600 dark:border-zinc-800 dark:text-zinc-400">
      <p>
        Last updated:{" "}
        <span className="font-medium text-zinc-900 dark:text-zinc-100">
          {label}
        </span>
      </p>
      <p className="mt-1">
        We refresh remote job data and role insights regularly so this page
        stays useful as the market shifts.
      </p>
    </section>
  );
}

export function BrandContextBlock() {
  return (
    <section className="mt-2 text-xs text-zinc-600 dark:text-zinc-400">
      <p>
        WorkAnywhere.pro is a remote careers engine, not just a job board. We
        combine live job data, company context, and AI-assisted insights to help
        you move faster toward roles that actually fit you.
      </p>
    </section>
  );
}
