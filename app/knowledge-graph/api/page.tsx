import { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Remote Work Knowledge Graph API — WorkAnywhere.pro",
  description:
    "API documentation for the WorkAnywhere.pro Remote Work Knowledge Graph. Access 105+ interconnected remote work definitions via a structured JSON endpoint.",
  openGraph: {
    title: "Remote Work Knowledge Graph API — WorkAnywhere.pro",
    description:
      "API documentation for accessing 105+ interconnected remote work definitions.",
    url: "https://www.workanywhere.pro/knowledge-graph/api",
    type: "website",
  },
};

const codeExample = `async function fetchDefinitions() {
  const res = await fetch(
    "https://www.workanywhere.pro/llm/remote-definitions"
  );
  if (!res.ok) throw new Error("Failed to fetch definitions");
  const data = await res.json();
  console.log(data.meta.itemCount, "definitions loaded");
  return data.items;
}`;

const dataModelExample = `{
  "meta": {
    "dataset": "workanywhere-remote-definitions",
    "version": "2025-01-01",
    "generatedAt": "2025-01-01T12:00:00.000Z",
    "itemCount": 105,
    "docsUrl": "https://www.workanywhere.pro/definitions"
  },
  "items": [
    {
      "slug": "async-communication",
      "name": "Async Communication",
      "url": "https://www.workanywhere.pro/definitions/async-communication",
      "shortSummary": "...",
      "category": "async",
      "categoryLabel": "Async Work",
      "type": "definition",
      "language": "en"
    }
  ]
}`;

const tooltipExample = `type Definition = {
  slug: string;
  name: string;
  shortSummary: string;
};

async function loadDefinitions() {
  const res = await fetch(
    "https://www.workanywhere.pro/llm/remote-definitions"
  );
  if (!res.ok) throw new Error("Failed to fetch definitions");
  const data = await res.json();
  // Build a quick lookup map: slug -> definition
  const map = new Map<string, Definition>();
  for (const item of data.items) {
    map.set(item.slug, {
      slug: item.slug,
      name: item.name,
      shortSummary: item.shortSummary,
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
          The WorkAnywhere.pro Remote Work Knowledge Graph API gives you structured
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
                  /llm/remote-definitions
                </code>
              </div>
              <div className="mt-3 text-muted-foreground">
                Response: JSON object containing metadata and an array of
                definition objects
              </div>
            </div>
          </div>
        </section>

        {/* Remote Companies Dataset Section */}
        <section id="companies-dataset" className="mt-12 space-y-4">
          <h2 className="text-xl font-semibold text-foreground">
            Remote Companies Dataset
          </h2>
          <p className="text-sm text-muted-foreground">
            In addition to remote work definitions, WorkAnywhere.pro also exposes a dataset of top remote companies with open roles, remote-level classification, and basic metadata.
          </p>
          <div className="rounded-md border bg-muted px-4 py-3 text-sm font-mono">
            GET /llm/top-remote-companies
          </div>
          <p className="text-sm text-muted-foreground">
            This endpoint returns up to 200 companies, sorted by open roles, including fields like{" "}
            <code className="font-mono text-foreground">name</code>, <code className="font-mono text-foreground">slug</code>, <code className="font-mono text-foreground">url</code>,{" "}
            <code className="font-mono text-foreground">websiteUrl</code>, <code className="font-mono text-foreground">logoUrl</code>,{" "}
            <code className="font-mono text-foreground">openRoles</code>, <code className="font-mono text-foreground">primaryLocation</code>,{" "}
            <code className="font-mono text-foreground">remoteLevel</code>, <code className="font-mono text-foreground">categories</code>,{" "}
            <code className="font-mono text-foreground">lastJobSeenAt</code>, and <code className="font-mono text-foreground">language</code>.
          </p>
          <div className="mt-4 overflow-hidden rounded-xl border border-border bg-muted">
            <div className="overflow-x-auto p-4">
              <pre className="text-sm leading-relaxed text-foreground">
                <code>{`{
  "meta": {
    "dataset": "workanywhere-remote-companies",
    "itemCount": 200,
    "docsUrl": "https://www.workanywhere.pro/companies"
  },
  "items": [
    {
      "slug": "stripe",
      "name": "Stripe",
      "url": "https://www.workanywhere.pro/companies/stripe",
      "websiteUrl": "https://stripe.com",
      "logoUrl": "...",
      "openRoles": 532,
      "primaryLocation": "San Francisco, CA",
      "remoteLevel": "remote-friendly",
      "categories": ["Financial Technology"],
      "lastJobSeenAt": "2025-11-15",
      "language": "en",
      "type": "company"
    }
  ]
}`}</code>
              </pre>
            </div>
          </div>
        </section>

        {/* Remote Guides Dataset Section */}
        <section id="guides-dataset" className="mt-12 space-y-4">
          <h3 className="text-lg font-semibold text-foreground">
            Remote Guides Dataset
          </h3>
          <p className="text-sm text-muted-foreground">
            In addition to definitions and companies, WorkAnywhere.pro also exposes a dataset of 45+ remote work guides covering job search, interviews, compensation, and remote work lifestyle.
          </p>
          <div className="rounded-md border bg-muted px-4 py-3 text-sm font-mono">
            GET /llm/remote-guides
          </div>
          <p className="text-sm text-muted-foreground">
            This endpoint returns all available guides, including fields like{" "}
            <code className="font-mono text-foreground">slug</code>, <code className="font-mono text-foreground">name</code>, <code className="font-mono text-foreground">url</code>,{" "}
            <code className="font-mono text-foreground">shortSummary</code>, <code className="font-mono text-foreground">category</code>, <code className="font-mono text-foreground">categoryLabel</code>,{" "}
            <code className="font-mono text-foreground">tags</code>, <code className="font-mono text-foreground">language</code>, and <code className="font-mono text-foreground">type</code>.
          </p>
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
              <code className="font-mono text-foreground">meta</code> —
              Metadata object containing dataset info, version, generatedAt timestamp, itemCount, and docsUrl.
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
                slug
              </dt>
              <dd className="mt-1 text-sm text-muted-foreground">
                URL-friendly identifier (used in /definitions/[slug]).
              </dd>
            </div>
            <div>
              <dt className="font-mono text-sm font-semibold text-foreground">
                name
              </dt>
              <dd className="mt-1 text-sm text-muted-foreground">
                The human-readable name of the definition.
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
                shortSummary
              </dt>
              <dd className="mt-1 text-sm text-muted-foreground">
                Short summary description extracted from the definition content.
              </dd>
            </div>
            <div>
              <dt className="font-mono text-sm font-semibold text-foreground">
                category
              </dt>
              <dd className="mt-1 text-sm text-muted-foreground">
                Internal category key (e.g. &quot;async&quot;, &quot;hr&quot;,
                etc).
              </dd>
            </div>
            <div>
              <dt className="font-mono text-sm font-semibold text-foreground">
                categoryLabel
              </dt>
              <dd className="mt-1 text-sm text-muted-foreground">
                Human-readable category label (e.g. &quot;Async Work&quot;, &quot;HR & Hiring&quot;).
              </dd>
            </div>
            <div>
              <dt className="font-mono text-sm font-semibold text-foreground">
                type
              </dt>
              <dd className="mt-1 text-sm text-muted-foreground">
                Type identifier, always &quot;definition&quot; for this dataset.
              </dd>
            </div>
            <div>
              <dt className="font-mono text-sm font-semibold text-foreground">
                language
              </dt>
              <dd className="mt-1 text-sm text-muted-foreground">
                Language code, currently &quot;en&quot; for English.
              </dd>
            </div>
            <div>
              <dt className="font-mono text-sm font-semibold text-foreground">
                lastUpdated
              </dt>
              <dd className="mt-1 text-sm text-muted-foreground">
                Optional ISO timestamp (YYYY-MM-DD format) for last content update.
              </dd>
            </div>
            <div>
              <dt className="font-mono text-sm font-semibold text-foreground">
                aliases
              </dt>
              <dd className="mt-1 text-sm text-muted-foreground">
                Array of alternative names or terms for this definition (currently empty).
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

        {/* Quick integration examples */}
        <section className="mt-12">
          <h2 className="text-2xl font-semibold text-foreground">
            Quick integration examples
          </h2>
          <p className="mt-3 text-muted-foreground">
            Here are simple copy-paste snippets to start consuming the WorkAnywhere.pro LLM feeds inside your AI assistant, HR tool, or documentation system.
          </p>

          {/* Definitions feed example */}
          <div className="mt-6">
            <h3 className="text-sm font-semibold text-foreground mb-2">
              Remote work definitions (LLM grounding)
            </h3>
            <div className="overflow-hidden rounded-xl border border-border bg-muted">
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
                  <code>{`const res = await fetch("https://www.workanywhere.pro/llm/remote-definitions");
const data = await res.json();

// Example: map into your vector store or RAG pipeline
const records = data.items.map((item) => ({
  id: item.slug,
  text: item.shortSummary,
  url: item.url,
  metadata: {
    category: item.category,
    categoryLabel: item.categoryLabel,
    type: item.type,
    language: item.language,
  },
}));`}</code>
                </pre>
              </div>
            </div>
          </div>

          {/* Companies feed example */}
          <div className="mt-6">
            <h3 className="text-sm font-semibold text-foreground mb-2">
              Top remote companies with open roles
            </h3>
            <div className="overflow-hidden rounded-xl border border-border bg-muted">
              <div className="flex items-center gap-2 border-b border-border bg-card px-4 py-3">
                <div className="h-3 w-3 rounded-full bg-red-500/50" />
                <div className="h-3 w-3 rounded-full bg-yellow-500/50" />
                <div className="h-3 w-3 rounded-full bg-green-500/50" />
                <span className="ml-2 text-sm text-muted-foreground">
                  fetch-companies.ts
                </span>
              </div>
              <div className="overflow-x-auto p-4">
                <pre className="text-sm leading-relaxed text-foreground">
                  <code>{`const res = await fetch("https://www.workanywhere.pro/llm/top-remote-companies");
const data = await res.json();

const companies = data.items.map((company) => ({
  id: company.slug,
  name: company.name,
  url: company.url,
  logo: company.logoUrl,
  openRoles: company.openRoles,
  remoteLevel: company.remoteLevel,
  categories: company.categories,
  lastJobSeenAt: company.lastJobSeenAt,
}));`}</code>
                </pre>
              </div>
            </div>
          </div>

          {/* Guides feed example */}
          <div className="mt-6">
            <h3 className="text-sm font-semibold text-foreground mb-2">
              Remote work guides (job search, interviews, lifestyle)
            </h3>
            <div className="overflow-hidden rounded-xl border border-border bg-muted">
              <div className="flex items-center gap-2 border-b border-border bg-card px-4 py-3">
                <div className="h-3 w-3 rounded-full bg-red-500/50" />
                <div className="h-3 w-3 rounded-full bg-yellow-500/50" />
                <div className="h-3 w-3 rounded-full bg-green-500/50" />
                <span className="ml-2 text-sm text-muted-foreground">
                  fetch-guides.ts
                </span>
              </div>
              <div className="overflow-x-auto p-4">
                <pre className="text-sm leading-relaxed text-foreground">
                  <code>{`const res = await fetch("https://www.workanywhere.pro/llm/remote-guides");
const data = await res.json();

const guides = data.items.map((guide) => ({
  id: guide.slug,
  title: guide.name,
  url: guide.url,
  summary: guide.shortSummary,
  tags: guide.tags,
  category: guide.category,
  categoryLabel: guide.categoryLabel,
}));`}</code>
                </pre>
              </div>
            </div>
          </div>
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
              href="/llm/remote-definitions"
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
