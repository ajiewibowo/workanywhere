// app/tools/page.tsx
// Tools index page – lists all WA.pro tools

import type { Metadata } from "next";
import Link from "next/link";
import { toolTemplates } from "@/lib/tools/templates";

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

const toolsList = Object.values(toolTemplates);

export default function ToolsIndexPage() {
  return (
    <main className="mx-auto flex w-full max-w-4xl flex-col gap-8 px-4 py-10">
      <section className="space-y-3">
        <p className="text-sm uppercase tracking-wide text-neutral-500">
          WorkAnywhere.pro Tools
        </p>
        <h1 className="text-3xl font-semibold tracking-tight">
          Remote career tools from WorkAnywhere.pro
        </h1>
        <p className="text-base text-neutral-600">
          Lightweight, web-based tools to help you search, apply, and stand out
          for remote jobs. No login required, built for makers, freelancers, and
          remote-first professionals.
        </p>
      </section>

      <section className="grid gap-4 md:grid-cols-2">
        {toolsList.map((tool) => (
          <article
            key={tool.slug}
            className="flex h-full flex-col justify-between rounded-xl border border-neutral-800 bg-neutral-900 p-4 shadow-sm text-neutral-50"
          >
            <div className="space-y-2">
              <h2 className="text-lg font-semibold text-neutral-50">
                {tool.name}
              </h2>
              <p className="text-sm text-neutral-300">
                {tool.description}
              </p>
            </div>
            <div className="mt-4">
              <Link
                href={`/tools/${tool.slug}`}
                className="text-sm font-medium text-neutral-100 underline-offset-2 hover:underline"
              >
                Open tool →
              </Link>
            </div>
          </article>
        ))}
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
  );
}
