import type { Metadata } from "next";
import Link from "next/link";
import { getAllDefinitions, DefinitionEntry } from "@/data/definitions";
import {
  DEFINITION_CATEGORIES,
  getDefinitionCategoryId,
  getDefinitionCategoryEmoji,
  DefinitionCategoryId,
} from "@/lib/definitionCategories";
import { Card } from "@/app/components/ui/card";
import { getSiteUrl } from "@/lib/site";
import { buildMetadata } from "@/lib/seo/metadata";

const baseUrl = "https://www.workanywhere.pro";

export const metadata: Metadata = buildMetadata("definition", {
  title: "Remote Work Definitions | WorkAnywhere.pro",
  description:
    "A glossary of remote work terms and concepts: async work, distributed teams, remote-first culture, digital nomad lifestyle, and more.",
  pathname: "/definitions",
});

interface DefinitionCardProps {
  definition: DefinitionEntry;
  icon?: string;
}

function DefinitionCard({ definition, icon }: DefinitionCardProps) {
  const displayIcon = icon ?? "📘";

  return (
    <Link
      href={`/definitions/${definition.slug}`}
      className="group rounded-lg border bg-card p-4 transition hover:bg-accent/40"
    >
      <div className="flex items-start gap-3">
        <div className="mt-0.5 flex h-8 w-8 items-center justify-center rounded-full bg-muted text-base">
          <span aria-hidden="true">{displayIcon}</span>
        </div>
        <div>
          <h3 className="mb-1 text-sm font-semibold group-hover:underline">
            {definition.title}
          </h3>
          <p className="text-xs text-muted-foreground line-clamp-3">
            {definition.excerpt}
          </p>
        </div>
      </div>
    </Link>
  );
}

export default function DefinitionsPage() {
  const definitions = getAllDefinitions();

  const byCategory = new Map<DefinitionCategoryId, DefinitionEntry[]>();

  for (const def of definitions) {
    const catId = getDefinitionCategoryId(def);
    if (!byCategory.has(catId)) {
      byCategory.set(catId, []);
    }
    byCategory.get(catId)!.push(def);
  }

  // Sort definitions within each category alphabetically by title
  for (const defs of byCategory.values()) {
    defs.sort((a, b) => a.title.localeCompare(b.title));
  }

  // JSON-LD Schema: WebPage
  const definitionsWebPageSchema = {
    "@context": "https://schema.org",
    "@type": "WebPage",
    name: "Remote Work Definitions — WorkAnywhere.pro",
    url: `${baseUrl}/definitions`,
    description:
      "Browse a structured set of remote work and async work definitions from the WorkAnywhere.pro Knowledge Graph.",
    isPartOf: {
      "@type": "WebSite",
      name: "WorkAnywhere.pro",
      url: baseUrl,
    },
  };

  // JSON-LD Schema: DefinedTermSet
  const definedTermSetSchema = {
    "@context": "https://schema.org",
    "@type": "DefinedTermSet",
    name: "WorkAnywhere.pro Remote Work Definitions",
    url: `${baseUrl}/definitions`,
    description:
      "A curated glossary of remote work, async work, and distributed team concepts from WorkAnywhere.pro.",
    creator: {
      "@type": "Organization",
      name: "WorkAnywhere.pro",
      url: baseUrl,
    },
    hasDefinedTerm: definitions.map((def) => ({
      "@type": "DefinedTerm",
      name: def.title,
      termCode: def.slug,
      url: `${baseUrl}/definitions/${def.slug}`,
      description: def.excerpt,
    })),
  };

  return (
    <main className="mx-auto w-full max-w-5xl px-4 py-10 lg:py-16">
      <script
        type="application/ld+json"
        suppressHydrationWarning
        dangerouslySetInnerHTML={{ __html: JSON.stringify(definitionsWebPageSchema) }}
      />
      <script
        type="application/ld+json"
        suppressHydrationWarning
        dangerouslySetInnerHTML={{ __html: JSON.stringify(definedTermSetSchema) }}
      />
      <nav className="mb-6 text-sm text-muted-foreground">
        <Link href="/" className="hover:underline">
          Home
        </Link>
        <span className="mx-1.5">/</span>
        <span className="font-medium text-foreground">Definitions</span>
      </nav>

      <header className="mb-8">
        <h1 className="mb-3 text-3xl font-semibold tracking-tight">
          Remote Work Definitions
        </h1>
        <p className="max-w-2xl text-base text-muted-foreground">
          A glossary of key terms and concepts in remote work, async culture,
          and distributed teams. Use these definitions to better understand
          modern workplace terminology.
        </p>
      </header>

      <Card className="mb-8 border bg-muted/50 px-4 py-3">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1">
            <h2 className="text-sm font-semibold text-foreground">
              Remote Work Knowledge Graph
            </h2>
            <p className="text-sm text-muted-foreground">
              All definitions on this page are part of the WorkAnywhere.pro Remote Work Knowledge Graph — a structured dataset for HR tools, documentation, and LLM integrations.
            </p>
          </div>
          <Link
            href="/knowledge-graph"
            className="inline-flex shrink-0 items-center text-sm font-medium text-primary hover:underline"
          >
            Learn more
          </Link>
        </div>
      </Card>

      <div className="mb-8 flex flex-wrap gap-2">
        {DEFINITION_CATEGORIES.map((cat) => {
          const hasItems = (byCategory.get(cat.id)?.length ?? 0) > 0;
          if (!hasItems) return null;
          return (
            <a
              key={cat.id}
              href={`#${cat.id}`}
              className="rounded-full border px-3 py-1 text-sm transition hover:bg-muted"
            >
              {cat.label}
            </a>
          );
        })}
      </div>

      {DEFINITION_CATEGORIES.map((cat) => {
        const defs = byCategory.get(cat.id) ?? [];
        if (!defs.length) return null;

        const emoji = getDefinitionCategoryEmoji(cat.id);

        return (
          <section key={cat.id} id={cat.id} className="mb-12 scroll-mt-24">
            <h2 className="mb-1 text-xl font-semibold">
              <span className="mr-2">{emoji}</span>
              {cat.label}
            </h2>
            <p className="mb-4 text-sm text-muted-foreground">
              {cat.description}
            </p>
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {defs.map((def) => (
                <DefinitionCard key={def.slug} definition={def} icon={emoji} />
              ))}
            </div>
          </section>
        );
      })}

      <section className="mt-12 border-t pt-8">
        <h2 className="mb-2 text-lg font-semibold">
          LLM & API access
        </h2>
        <p className="mb-2 text-sm text-muted-foreground">
          Want to use this remote work taxonomy inside your AI assistant, HR product, or documentation system? WorkAnywhere.pro exposes the same definitions as a lightweight JSON feed.
        </p>
        <p className="text-sm">
          Public endpoint:{" "}
          <Link
            href="/llm/remote-definitions"
            className="font-mono text-xs underline underline-offset-2 hover:text-foreground"
          >
            {getSiteUrl()}/llm/remote-definitions
          </Link>
        </p>
      </section>
    </main>
  );
}
