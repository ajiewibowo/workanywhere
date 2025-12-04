// app/tools/[slug]/page.tsx
// Dynamic tools page powered by Tools Engine v1

import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getToolDefinition, buildToolMetadata } from "@/lib/tools/engine";
import { softwareApplicationSchema } from "@/lib/tools/schema/software-application";
import { resumeKeywordExtractorHowToSchema } from "@/lib/tools/schema/howto";
import Link from "next/link";

type ToolPageProps = {
  params: Promise<{ slug: string }>;
  searchParams?: Promise<{ q?: string }>;
};

export async function generateMetadata({
  params,
}: ToolPageProps): Promise<Metadata> {
  const { slug } = await params;
  const tool = getToolDefinition(slug);

  if (!tool) {
    return {
      title: "Tool not found – WorkAnywhere.pro",
      description: "The requested tool does not exist on WorkAnywhere.pro.",
    };
  }

  const meta = buildToolMetadata(tool);

  return {
    title: meta.title,
    description: meta.description,
    keywords: meta.keywords,
    alternates: {
      canonical: `https://www.workanywhere.pro/tools/${tool.slug}`,
    },
    openGraph: {
      title: meta.title,
      description: meta.description,
      url: `https://www.workanywhere.pro/tools/${tool.slug}`,
      type: "website",
    },
  };
}

export default async function ToolPage(props: ToolPageProps) {
  const { slug } = await props.params;
  const tool = getToolDefinition(slug);

  if (!tool) {
    notFound();
  }

  const search = props.searchParams ? await props.searchParams : {};
  const query = typeof search?.q === "string" ? search.q : "";
  const trimmedInput = query?.trim() ?? "";

  const output = trimmedInput ? await tool.generate(trimmedInput) : null;

  const schema = softwareApplicationSchema({
    name: tool.name,
    description: tool.description,
    slug: tool.slug,
  });

  const isResumeTool = tool.slug === "resume-keyword-extractor";
  const howToSchema = isResumeTool
    ? resumeKeywordExtractorHowToSchema()
    : null;

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col gap-8 px-4 py-10">
      <section className="space-y-3">
        <p className="text-sm uppercase tracking-wide text-neutral-500">
          WorkAnywhere.pro Tools
        </p>
        <h1 className="text-3xl font-semibold tracking-tight">
          {tool.name}
        </h1>
        <p className="text-base text-neutral-600">{tool.description}</p>
        {tool.instructions && tool.instructions.length > 0 && (
          <ul className="list-disc space-y-1 pl-5 text-sm text-neutral-600">
            {tool.instructions.map((step, idx) => (
              <li key={idx}>{step}</li>
            ))}
          </ul>
        )}
      </section>

      <section className="space-y-4 rounded-xl border border-neutral-200 bg-white p-4 shadow-sm">
        <form className="space-y-4" method="GET">
          <div className="space-y-2">
            <label
              htmlFor="q"
              className="text-sm font-medium text-neutral-800"
            >
              {isResumeTool ? "Paste your resume text" : "Enter a job title"}
            </label>
            {isResumeTool ? (
              <textarea
                id="q"
                name="q"
                defaultValue={query}
                rows={8}
                className="w-full rounded-md border border-neutral-300 bg-white px-3 py-2 text-sm text-neutral-900 shadow-sm outline-none ring-0 focus:border-neutral-800"
                placeholder={
                  "Paste your resume or profile summary here..."
                }
              />
            ) : (
              <input
                id="q"
                name="q"
                type="text"
                defaultValue={query}
                className="w-full rounded-md border border-neutral-300 bg-white px-3 py-2 text-sm text-neutral-900 shadow-sm outline-none ring-0 focus:border-neutral-800"
                placeholder={"e.g. Senior Software Engineer"}
              />
            )}
          </div>

          <button
            type="submit"
            className="inline-flex items-center justify-center rounded-md border border-neutral-800 bg-neutral-900 px-4 py-2 text-sm font-medium text-white hover:bg-neutral-800"
          >
            Run tool
          </button>
        </form>

        <div className="space-y-2">
          <h2 className="text-sm font-semibold text-neutral-800">
            Result
          </h2>
          <div className="min-h-[3rem] rounded-md border border-dashed border-neutral-300 bg-neutral-50 px-3 py-2 text-sm text-neutral-800">
            {!trimmedInput && (
              <p className="text-neutral-500">
                Enter input above and click &quot;Run tool&quot; to see the
                result.
              </p>
            )}
            {trimmedInput && output && (
              <div className="space-y-1">
                {Array.isArray(output) ? (
                  <ul className="list-disc space-y-1 pl-5">
                    {output.map((item, idx) => (
                      <li key={idx}>{item}</li>
                    ))}
                  </ul>
                ) : (
                  <p>{output}</p>
                )}
              </div>
            )}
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
            href="/remote-jobs/software-engineer"
            className="text-neutral-700 underline-offset-2 hover:underline dark:text-neutral-100"
          >
            Explore Software Engineer roles →
          </Link>
        </div>
      </section>

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(schema),
        }}
      />
      {howToSchema && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(howToSchema),
          }}
        />
      )}
    </main>
  );
}
