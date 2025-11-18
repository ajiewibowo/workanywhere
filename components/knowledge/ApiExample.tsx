"use client";

import Link from "next/link";
import { Section, trackCta } from "./Section";
import { getSiteUrl } from "@/lib/site";

interface ApiExampleProps {
  id?: string;
}

const jsonExample = `{
  "title": "Async Communication",
  "slug": "async-communication",
  "excerpt": "Work that moves forward without requiring real-time responses.",
  "categoryId": "async",
  "url": "https://www.workanywhere.pro/definitions/async-communication",
  "sections": [
    { "heading": "What It Means", "content": "..." },
    { "heading": "Benefits", "items": ["Deep work", "Less burnout"] },
    { "heading": "Best Practices", "items": ["Record decisions", "Document standards"] }
  ],
  "relatedTerms": ["documentation-culture", "meeting-reduction"]
}`;

export function ApiExample({ id }: ApiExampleProps) {
  const baseUrl = getSiteUrl();
  const llmDefinitionsUrl = `${baseUrl}/llm/remote-definitions`;

  return (
    <Section id={id}>
      <div className="text-center">
        <h2 className="text-3xl font-bold tracking-tight text-foreground md:text-4xl">
          Integrate the Knowledge Graph Into Your Product
        </h2>
      </div>

      <div className="mx-auto mt-10 max-w-4xl">
        <div className="overflow-hidden rounded-2xl border border-border bg-muted">
          <div className="flex items-center gap-2 border-b border-border bg-card px-4 py-3">
            <div className="h-3 w-3 rounded-full bg-red-500/50" />
            <div className="h-3 w-3 rounded-full bg-yellow-500/50" />
            <div className="h-3 w-3 rounded-full bg-green-500/50" />
            <span className="ml-2 text-sm text-muted-foreground">
              /llm/remote-definitions
            </span>
          </div>
          <div className="overflow-x-auto p-4">
            <pre className="text-sm leading-relaxed text-foreground">
              <code>{jsonExample}</code>
            </pre>
          </div>
        </div>

        <p className="mt-4 text-center text-xs text-muted-foreground">
          Public LLM-ready definitions feed:{" "}
          <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-xs">
            {llmDefinitionsUrl}
          </code>
        </p>

        <div className="mt-8 flex flex-col items-center justify-center gap-4 sm:flex-row">
          <Link
            href="/llm/remote-definitions"
            onClick={() => trackCta("api_try_api")}
            className="inline-flex h-11 items-center justify-center rounded-lg bg-primary px-6 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Try API
          </Link>
          <Link
            href="/definitions"
            onClick={() => trackCta("api_more_examples")}
            className="inline-flex h-11 items-center justify-center rounded-lg border border-border bg-background px-6 text-sm font-semibold text-foreground transition-colors hover:bg-muted"
          >
            More Examples
          </Link>
        </div>

        <div className="mt-4 text-center">
          <Link
            href="/knowledge-graph/api"
            onClick={() => trackCta("api_view_full_docs")}
            className="text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
          >
            View full API docs
          </Link>
        </div>
      </div>
    </Section>
  );
}
