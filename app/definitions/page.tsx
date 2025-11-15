import type { Metadata } from "next";
import Link from "next/link";
import { getAllDefinitions } from "@/data/definitions";

const baseUrl = "https://www.workanywhere.pro";

export const metadata: Metadata = {
  title: "Remote Work Definitions | WorkAnywhere.pro",
  description:
    "A glossary of remote work terms and concepts: async work, distributed teams, remote-first culture, digital nomad lifestyle, and more.",
  alternates: {
    canonical: `${baseUrl}/definitions`,
  },
};

export default function DefinitionsPage() {
  const definitions = getAllDefinitions().sort((a, b) =>
    a.title.localeCompare(b.title),
  );

  return (
    <main className="mx-auto w-full max-w-5xl px-4 py-10 lg:py-16">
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

      <div className="grid gap-3 md:grid-cols-2">
        {definitions.map((entry) => (
          <Link
            key={entry.slug}
            href={`/definitions/${entry.slug}`}
            className="group rounded-lg border bg-card p-4 transition hover:bg-accent/40"
          >
            <div className="flex items-start gap-3">
              <div className="mt-0.5 flex h-8 w-8 items-center justify-center rounded-full bg-muted text-base">
                <span>📖</span>
              </div>
              <div>
                <h3 className="mb-1 text-sm font-semibold group-hover:underline">
                  {entry.title}
                </h3>
                <p className="text-xs text-muted-foreground line-clamp-3">
                  {entry.excerpt}
                </p>
              </div>
            </div>
          </Link>
        ))}
      </div>
    </main>
  );
}
