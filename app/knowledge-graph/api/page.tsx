import { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Remote Work Knowledge Graph API — WorkAnywhere",
  description:
    "API documentation for the WorkAnywhere Remote Work Knowledge Graph. Access 105+ interconnected remote work definitions via a structured JSON endpoint.",
  openGraph: {
    title: "Remote Work Knowledge Graph API — WorkAnywhere",
    description:
      "API documentation for accessing 105+ interconnected remote work definitions.",
    url: "https://www.workanywhere.pro/knowledge-graph/api",
    type: "website",
  },
};

const codeExample = `async function fetchDefinitions() {
  const res = await fetch(
    "https://www.workanywhere.pro/api/llm/definitions-feed"
  );
  if (!res.ok) throw new Error("Failed to fetch definitions");
  const data = await res.json();
  console.log(data.itemCount, "definitions loaded");
  return data.items;
}`;

const dataModelExample = `{
  "itemCount": 105,
  "generatedAt": "2025-01-01T12:00:00.000Z",
  "items": [
    {
      "title": "Async Communication",
      "slug": "async-communication",
      "url": "https://www.workanywhere.pro/definitions/async-communication",
      "excerpt": "...",
      "categoryId": "async",
      "sections": [ /* ... */ ],
      "relatedTerms": [ /* ... */ ]
    }
  ]
}`;

const tooltipExample = `type Definition = {
  slug: string;
  title: string;
  excerpt: string;
};

async function loadDefinitions() {
  const res = await fetch(
    "https://www.workanywhere.pro/api/llm/definitions-feed"
  );
  if (!res.ok) throw new Error("Failed to fetch definitions");
  const data = await res.json();
  // Build a quick lookup map: slug -> definition
  const map = new Map<string, Definition>();
  for (const item of data.items) {
    map.set(item.slug, {
      slug: item.slug,
      title: item.title,
      excerpt: item.excerpt,
    });
  }
  return map;
}

// Example idea for an <RemoteTerm> component:
// <RemoteTerm slug="async-communication">async communication</RemoteTerm>`;

export default function KnowledgeGraphApiPage() {
  return (
    <main className="py-16 md:py-24">
      <div className="mx-auto max-w-3xl px-4">
        <h1 className="text-4xl font-bold tracking-tight text-foreground md:text-5xl">
          Remote Work Knowledge Graph API
        </h1>

        <p className="mt-6 text-lg leading-relaxed text-muted-foreground">
          The WorkAnywhere Remote Work Knowledge Graph API gives you structured
          access to 105+ interconnected remote work concepts. You can use this
          endpoint to power glossaries, inline tooltips, documentation systems,
          HR tools, and LLM/RAG integrations.
        </p>

        {/* Who is this API for? */}
        <section className="mt-12">
          <h2 className="text-2xl font-semibold text-foreground">
            Who is this API for?
          </h2>
          <ul className="mt-4 space-y-3 text-muted-foreground">
            <li className="flex items-start gap-3">
              <span className="mt-1.5 h-2 w-2 flex-shrink-0 rounded-full bg-primary" />
              HR and PeopleOps teams who want a shared language for remote work.
            </li>
            <li className="flex items-start gap-3">
              <span className="mt-1.5 h-2 w-2 flex-shrink-0 rounded-full bg-primary" />
              SaaS products (ATS, onboarding, LMS) that need in-app definitions
              and tooltips.
            </li>
            <li className="flex items-start gap-3">
              <span className="mt-1.5 h-2 w-2 flex-shrink-0 rounded-full bg-primary" />
              Documentation and knowledge base owners (Notion, Confluence,
              internal wikis).
            </li>
            <li className="flex items-start gap-3">
              <span className="mt-1.5 h-2 w-2 flex-shrink-0 rounded-full bg-primary" />
              Teams building internal AI assistants or RAG systems.
            </li>
            <li className="flex items-start gap-3">
              <span className="mt-1.5 h-2 w-2 flex-shrink-0 rounded-full bg-primary" />
              Agencies and consultants standardizing remote-work terminology
              across clients.
            </li>
          </ul>
        </section>

        {/* Endpoint Section */}
        <section className="mt-12">
          <h2 className="text-2xl font-semibold text-foreground">Endpoint</h2>
          <div className="mt-4 overflow-hidden rounded-xl border border-border bg-muted">
            <div className="p-4 font-mono text-sm">
              <div className="flex items-center gap-2">
                <span className="rounded bg-primary/10 px-2 py-1 text-xs font-semibold text-primary">
                  GET
                </span>
                <code className="text-foreground">
                  /api/llm/definitions-feed
                </code>
              </div>
              <div className="mt-3 text-muted-foreground">
                Response: JSON object containing metadata and an array of
                definition objects
              </div>
            </div>
          </div>
        </section>

        {/* Data model at a glance */}
        <section className="mt-12">
          <h2 className="text-2xl font-semibold text-foreground">
            Data model at a glance
          </h2>
          <p className="mt-3 text-muted-foreground">
            The top-level JSON response looks like this:
          </p>
          <div className="mt-4 overflow-hidden rounded-xl border border-border bg-muted">
            <div className="overflow-x-auto p-4">
              <pre className="text-sm leading-relaxed text-foreground">
                <code>{dataModelExample}</code>
              </pre>
            </div>
          </div>
          <ul className="mt-4 space-y-2 text-sm text-muted-foreground">
            <li>
              <code className="font-mono text-foreground">itemCount</code> —
              Total number of definitions in the feed.
            </li>
            <li>
              <code className="font-mono text-foreground">generatedAt</code> —
              ISO timestamp for when this snapshot was built.
            </li>
            <li>
              <code className="font-mono text-foreground">items</code> — Array
              of Definition objects (described below).
            </li>
          </ul>
        </section>

        {/* Response Shape Section */}
        <section className="mt-12">
          <h2 className="text-2xl font-semibold text-foreground">
            Definition object fields
          </h2>
          <p className="mt-3 text-muted-foreground">
            Each element in the <code className="font-mono">items</code> array
            contains the following fields:
          </p>
          <dl className="mt-4 space-y-4">
            <div>
              <dt className="font-mono text-sm font-semibold text-foreground">
                title
              </dt>
              <dd className="mt-1 text-sm text-muted-foreground">
                The human-readable name of the definition.
              </dd>
            </div>
            <div>
              <dt className="font-mono text-sm font-semibold text-foreground">
                slug
              </dt>
              <dd className="mt-1 text-sm text-muted-foreground">
                URL-friendly identifier (used in /definitions/[slug]).
              </dd>
            </div>
            <div>
              <dt className="font-mono text-sm font-semibold text-foreground">
                url
              </dt>
              <dd className="mt-1 text-sm text-muted-foreground">
                Public URL for the full definition page.
              </dd>
            </div>
            <div>
              <dt className="font-mono text-sm font-semibold text-foreground">
                excerpt
              </dt>
              <dd className="mt-1 text-sm text-muted-foreground">
                Short summary description.
              </dd>
            </div>
            <div>
              <dt className="font-mono text-sm font-semibold text-foreground">
                categoryId
              </dt>
              <dd className="mt-1 text-sm text-muted-foreground">
                Internal category key (e.g. &quot;async&quot;, &quot;hr&quot;,
                etc).
              </dd>
            </div>
            <div>
              <dt className="font-mono text-sm font-semibold text-foreground">
                sections
              </dt>
              <dd className="mt-1 text-sm text-muted-foreground">
                Array of structured content blocks:
                <ul className="mt-2 ml-4 list-disc space-y-1">
                  <li>
                    <code className="text-xs">heading</code> — Section heading
                    (e.g. &quot;What It Means&quot;, &quot;Benefits&quot;).
                  </li>
                  <li>
                    <code className="text-xs">content</code> — Optional
                    rich-text paragraph.
                  </li>
                  <li>
                    <code className="text-xs">items</code> — Optional list of
                    bullet points.
                  </li>
                </ul>
              </dd>
            </div>
            <div>
              <dt className="font-mono text-sm font-semibold text-foreground">
                relatedTerms
              </dt>
              <dd className="mt-1 text-sm text-muted-foreground">
                Array of slugs for related definitions.
              </dd>
            </div>
            <div>
              <dt className="font-mono text-sm font-semibold text-foreground">
                lastUpdated
              </dt>
              <dd className="mt-1 text-sm text-muted-foreground">
                Optional ISO timestamp for last content update.
              </dd>
            </div>
          </dl>
        </section>

        {/* Quick Start Section */}
        <section className="mt-12">
          <h2 className="text-2xl font-semibold text-foreground">
            Quick Start — Fetching Definitions
          </h2>
          <p className="mt-3 text-muted-foreground">
            Here&apos;s a simple example of how to fetch definitions in
            TypeScript/JavaScript:
          </p>
          <div className="mt-4 overflow-hidden rounded-xl border border-border bg-muted">
            <div className="flex items-center gap-2 border-b border-border bg-card px-4 py-3">
              <div className="h-3 w-3 rounded-full bg-red-500/50" />
              <div className="h-3 w-3 rounded-full bg-yellow-500/50" />
              <div className="h-3 w-3 rounded-full bg-green-500/50" />
              <span className="ml-2 text-sm text-muted-foreground">
                fetch-definitions.ts
              </span>
            </div>
            <div className="overflow-x-auto p-4">
              <pre className="text-sm leading-relaxed text-foreground">
                <code>{codeExample}</code>
              </pre>
            </div>
          </div>
        </section>

        {/* Example: Inline tooltips */}
        <section className="mt-12">
          <h2 className="text-2xl font-semibold text-foreground">
            Example: Inline tooltips in an HR web app
          </h2>
          <p className="mt-3 text-muted-foreground">
            Build a lookup map to power interactive tooltips in your
            application:
          </p>
          <div className="mt-4 overflow-hidden rounded-xl border border-border bg-muted">
            <div className="flex items-center gap-2 border-b border-border bg-card px-4 py-3">
              <div className="h-3 w-3 rounded-full bg-red-500/50" />
              <div className="h-3 w-3 rounded-full bg-yellow-500/50" />
              <div className="h-3 w-3 rounded-full bg-green-500/50" />
              <span className="ml-2 text-sm text-muted-foreground">
                tooltips.tsx
              </span>
            </div>
            <div className="overflow-x-auto p-4">
              <pre className="text-sm leading-relaxed text-foreground">
                <code>{tooltipExample}</code>
              </pre>
            </div>
          </div>
          <ul className="mt-4 space-y-2 text-sm text-muted-foreground">
            <li className="flex items-start gap-2">
              <span className="mt-1 h-1.5 w-1.5 flex-shrink-0 rounded-full bg-muted-foreground" />
              Show a tooltip with the definition when users hover over a
              remote-work term.
            </li>
            <li className="flex items-start gap-2">
              <span className="mt-1 h-1.5 w-1.5 flex-shrink-0 rounded-full bg-muted-foreground" />
              Link to the full /definitions/[slug] page on click.
            </li>
            <li className="flex items-start gap-2">
              <span className="mt-1 h-1.5 w-1.5 flex-shrink-0 rounded-full bg-muted-foreground" />
              Reuse the same definitions across multiple pages in your app.
            </li>
          </ul>
        </section>

        {/* Example Use Cases Section */}
        <section className="mt-12">
          <h2 className="text-2xl font-semibold text-foreground">
            Example Use Cases
          </h2>
          <ul className="mt-4 space-y-3 text-muted-foreground">
            <li className="flex items-start gap-3">
              <span className="mt-1.5 h-2 w-2 flex-shrink-0 rounded-full bg-primary" />
              Render a public glossary of remote work terms on your website.
            </li>
            <li className="flex items-start gap-3">
              <span className="mt-1.5 h-2 w-2 flex-shrink-0 rounded-full bg-primary" />
              Power inline tooltips for remote work concepts in HR tools and
              onboarding flows.
            </li>
            <li className="flex items-start gap-3">
              <span className="mt-1.5 h-2 w-2 flex-shrink-0 rounded-full bg-primary" />
              Export definitions into a Notion database or internal wiki as a
              remote-work glossary.
            </li>
            <li className="flex items-start gap-3">
              <span className="mt-1.5 h-2 w-2 flex-shrink-0 rounded-full bg-primary" />
              Use the sections content as high-quality grounding data for an
              internal LLM assistant that answers questions about your
              remote-work policies.
            </li>
            <li className="flex items-start gap-3">
              <span className="mt-1.5 h-2 w-2 flex-shrink-0 rounded-full bg-primary" />
              Keep an always-up-to-date &quot;source of truth&quot; for
              remote-work terminology across teams and tools.
            </li>
            <li className="flex items-start gap-3">
              <span className="mt-1.5 h-2 w-2 flex-shrink-0 rounded-full bg-primary" />
              Sync definitions into Confluence, Slite, or other documentation
              systems.
            </li>
          </ul>
        </section>

        {/* Try the JSON Feed Section */}
        <section className="mt-16 rounded-2xl border border-border bg-muted/30 p-8 text-center">
          <h2 className="text-2xl font-semibold text-foreground">
            Try the JSON Feed
          </h2>
          <p className="mt-3 text-muted-foreground">
            Ready to integrate? Open the live JSON feed to see the full dataset.
          </p>
          <div className="mt-6 flex flex-col items-center justify-center gap-4 sm:flex-row">
            <Link
              href="/api/llm/definitions-feed"
              className="inline-flex h-11 items-center justify-center rounded-lg bg-primary px-6 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
            >
              Open JSON Feed
            </Link>
            <Link
              href="/knowledge-graph"
              className="inline-flex h-11 items-center justify-center rounded-lg border border-border bg-background px-6 text-sm font-semibold text-foreground transition-colors hover:bg-muted"
            >
              Back to Knowledge Graph
            </Link>
          </div>
        </section>
      </div>
    </main>
  );
}
