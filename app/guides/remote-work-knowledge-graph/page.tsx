import type { Metadata } from "next";
import Link from "next/link";
import Markdown from "react-markdown";
import remarkGfm from "remark-gfm";

const baseUrl = "https://www.workanywhere.pro";

export const metadata: Metadata = {
  title: "What Is the Remote Work Knowledge Graph? (And Why Modern Teams Need It) | WorkAnywhere.pro",
  description:
    "The WorkAnywhere Knowledge Graph is a structured, curated dataset of remote-work concepts, definitions, and operational frameworks—built so modern teams and tools can speak a shared language.",
  alternates: {
    canonical: `${baseUrl}/guides/remote-work-knowledge-graph`,
  },
  openGraph: {
    title: "What Is the Remote Work Knowledge Graph? (And Why Modern Teams Need It) | WorkAnywhere.pro",
    description:
      "The WorkAnywhere Knowledge Graph is a structured, curated dataset of remote-work concepts, definitions, and operational frameworks—built so modern teams and tools can speak a shared language.",
    url: `${baseUrl}/guides/remote-work-knowledge-graph`,
    type: "article",
  },
};

const articleContentPart1 = `# What Is the Remote Work Knowledge Graph? (And Why Modern Teams Need It)

Remote work has exploded in the last decade.

Teams are spread across continents, tools multiply every year, and new work cultures emerge faster than companies can document them.

But one thing hasn't evolved:

The language of remote work.

Ask five companies what "async work" means

→ you'll get five different answers.

Same with "remote-first," "trust-based culture," "documentation workflow," or even basic terms like "coworking space" or "deep work."

This inconsistency creates friction:

- HR teams onboard employees with different definitions
- Managers and ICs aren't aligned
- ATS/HR tools use mixed terminology
- AI assistants hallucinate or misinterpret concepts
- Documentation becomes fragmented and siloed

So we built something new.

## 🌐 The WorkAnywhere Remote Work Knowledge Graph

The WorkAnywhere Knowledge Graph is a structured, curated dataset of remote-work concepts, definitions, and operational frameworks—built so modern teams and tools can speak a shared language.

It contains:

- 105+ human-curated definitions
- 300+ semantic relationships between terms
- 5 high-level categories (async work, HR, operations, culture, etc.)
- LLM-structured JSON accessible via API
- Canonical URLs for reference
- Cross-links to 60+ remote work guides`;

const articleContentPart2 = `It's like a dictionary, a wiki, a handbook, and a machine-readable API—all in one.

Designed for:

- Remote-first teams
- HR / PeopleOps
- Learning & onboarding teams
- SaaS tools (ATS, HRIS, onboarding, documentation)
- AI assistants & LLM / RAG systems

## 📚 Why Terminology Matters More Than Ever

Remote work introduces concepts that didn't even exist 10 years ago:

- Async communication
- Output-driven work
- Writing culture
- Deep work
- Remote-first vs remote-friendly
- Distributed operations
- Time-zone independent workflows
- Trust and visibility systems
- Documentation debt
- Meeting-reduction frameworks

When companies define these inconsistently, problems arise:

- Misalignment in expectations
- Poor onboarding
- Duplicate definitions in multiple tools
- Confusing documentation
- AI workflows that misinterpret terms

A unified knowledge graph solves this by becoming the source of truth.`;

const articleContentPart3 = `## 🧠 How the Knowledge Graph Is Structured

The system is built on:

### 1. Clear taxonomy (5 categories)

- Core remote work concepts
- Async work & documentation
- Hiring, HR & PeopleOps
- Operations, IT & security
- Culture, collaboration, rituals

### 2. Well-structured definitions

Each entry includes:

- Human-written definition
- Excerpt
- Canonical URL
- Category
- Sections (meaning, patterns, best practices, examples)
- Related terms (graph edges)

### 3. LLM-friendly API output

Every definition is returned in a machine-readable format:

\`\`\`json
{
  "title": "Async Communication",
  "slug": "async-communication",
  "excerpt": "...",
  "sections": [...],
  "relatedTerms": [...]
}
\`\`\`

Perfect for:

- AI grounding
- contextual tooltips
- knowledge engines
- integrations

## 🛠️ Practical Use Cases

### 1. HR / PeopleOps

Standardize terminology in:

- onboarding
- expectations docs
- performance frameworks
- remote-work policies

### 2. SaaS Tools

ATS, HRIS, onboarding, or L&D platforms can embed tooltips:

Hover "async work" → definition appears instantly.

### 3. Documentation & Wikis

Teams using Notion, Confluence, Slite, or internal wikis can sync the dataset as a glossary.

### 4. AI Assistants / LLMs

Give your AI agent grounding:

- consistent definitions
- organizational language
- reduced hallucinations

### 5. Research & Consulting

Remote ops practitioners can reference a canonical database.`;

const articleContentPart4 = `## 🔌 How the API Works (Simple Example)

Copy & paste:

\`\`\`javascript
const res = await fetch(
  "https://www.workanywhere.pro/api/llm/definitions-feed"
);

const data = await res.json();
console.log(data.items[0]);
\`\`\`

Want inline tooltips?

\`<RemoteTerm slug="deep-work">deep work</RemoteTerm>\`

Your app instantly displays a tooltip with definition + link.

## 🤝 Why We Built This

Remote work won, but the world still lacks a shared operational language.

Companies invent their own terms, copy definitions from random blogs, or rely on tribal knowledge that lives in Slack threads.

We believe:

Remote work deserves a standardized, modern vocabulary—human-readable and machine-readable.

That's what we're building. For teams, for tools, and for the future of work.`;

export default function RemoteWorkKnowledgeGraphPage() {
  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-10 lg:py-16">
      <nav className="mb-6 text-sm text-muted-foreground">
        <Link href="/" className="hover:underline">
          Home
        </Link>
        <span className="mx-1.5">/</span>
        <Link href="/guides" className="hover:underline">
          Guides
        </Link>
        <span className="mx-1.5">/</span>
        <span className="font-medium text-foreground">
          Remote Work Knowledge Graph
        </span>
      </nav>

      <article className="prose max-w-none dark:prose-invert">
        <div className="prose prose-lg max-w-none dark:prose-invert [&>h1]:mb-4 [&>h1]:text-3xl [&>h1]:font-semibold [&>h1]:tracking-tight [&>h2]:mb-3 [&>h2]:mt-8 [&>h2]:text-2xl [&>h2]:font-semibold [&>h2]:tracking-tight [&>h3]:mb-2 [&>h3]:mt-6 [&>h3]:text-xl [&>h3]:font-semibold [&>p]:mb-4 [&>p]:leading-relaxed [&>ul]:mb-4 [&>ul]:list-disc [&>ul]:pl-6 [&>ul>li]:mb-2 [&>code]:rounded [&>code]:bg-muted [&>code]:px-1 [&>code]:py-0.5 [&>code]:text-sm [&>pre]:mb-4 [&>pre]:rounded-lg [&>pre]:bg-muted [&>pre]:p-4 [&>pre>code]:bg-transparent [&>pre>code]:p-0 [&>blockquote]:border-l-4 [&>blockquote]:border-primary [&>blockquote]:pl-4 [&>blockquote]:italic">
          <Markdown remarkPlugins={[remarkGfm]}>{articleContentPart1}</Markdown>
        </div>

        {/* Module 1: Interactive Demo Callout */}
        <div className="not-prose my-6">
          <blockquote className="border-l-4 border-primary pl-4 italic text-lg">
            <p className="font-semibold mb-2">💡 Interactive Demo Available</p>
            <p className="mb-2">
              Curious how the Knowledge Graph looks in action?
            </p>
            <p className="mb-2">
              Explore the fully interactive, visual version here:
            </p>
            <p className="mb-2">
              👉 <Link href="/knowledge-graph" className="font-semibold hover:underline">Browse the Knowledge Graph →</Link>
            </p>
            <p>
              See categories, relationships, and definitions—all beautifully connected.
            </p>
          </blockquote>
        </div>

        {/* Module 2: Feature Highlight Strip */}
        <div className="not-prose my-6 grid grid-cols-1 md:grid-cols-3 gap-4">
          <Link href="/definitions" className="rounded-xl border border-border bg-muted/50 p-4 hover:bg-muted transition">
            <div className="text-xl font-semibold mb-1">105+ Definitions</div>
            <p className="text-sm text-muted-foreground">Browse the full library of remote-work concepts.</p>
          </Link>
          <Link href="/knowledge-graph" className="rounded-xl border border-border bg-muted/50 p-4 hover:bg-muted transition">
            <div className="text-xl font-semibold mb-1">Visual Graph</div>
            <p className="text-sm text-muted-foreground">Explore categories & relationships in one place.</p>
          </Link>
          <Link href="/knowledge-graph/api" className="rounded-xl border border-border bg-muted/50 p-4 hover:bg-muted transition">
            <div className="text-xl font-semibold mb-1">LLM-ready API</div>
            <p className="text-sm text-muted-foreground">Integrate structured definitions into your product.</p>
          </Link>
        </div>

        <div className="prose prose-lg max-w-none dark:prose-invert [&>h1]:mb-4 [&>h1]:text-3xl [&>h1]:font-semibold [&>h1]:tracking-tight [&>h2]:mb-3 [&>h2]:mt-8 [&>h2]:text-2xl [&>h2]:font-semibold [&>h2]:tracking-tight [&>h3]:mb-2 [&>h3]:mt-6 [&>h3]:text-xl [&>h3]:font-semibold [&>p]:mb-4 [&>p]:leading-relaxed [&>ul]:mb-4 [&>ul]:list-disc [&>ul]:pl-6 [&>ul>li]:mb-2 [&>code]:rounded [&>code]:bg-muted [&>code]:px-1 [&>code]:py-0.5 [&>code]:text-sm [&>pre]:mb-4 [&>pre]:rounded-lg [&>pre]:bg-muted [&>pre]:p-4 [&>pre>code]:bg-transparent [&>pre>code]:p-0 [&>blockquote]:border-l-4 [&>blockquote]:border-primary [&>blockquote]:pl-4 [&>blockquote]:italic">
          <Markdown remarkPlugins={[remarkGfm]}>{articleContentPart2}</Markdown>
        </div>

        {/* Module 3: Did You Know Block */}
        <div className="not-prose my-6">
          <blockquote className="border-l-4 border-primary pl-4 italic">
            <h4 className="font-semibold text-lg mb-2 not-italic">🧠 Did You Know?</h4>
            <p className="mb-2 not-italic">
              Over 70% of remote teams define "async work" differently.
            </p>
            <p className="mb-2 not-italic">
              This single terminology mismatch leads to:
            </p>
            <ul className="list-disc pl-6 mb-2 not-italic">
              <li>inconsistent expectations</li>
              <li>unclear documentation</li>
              <li>misaligned workflows</li>
              <li>onboarding confusion</li>
            </ul>
            <p className="not-italic">
              That's exactly the problem the Knowledge Graph solves.
            </p>
          </blockquote>
        </div>

        <div className="prose prose-lg max-w-none dark:prose-invert [&>h1]:mb-4 [&>h1]:text-3xl [&>h1]:font-semibold [&>h1]:tracking-tight [&>h2]:mb-3 [&>h2]:mt-8 [&>h2]:text-2xl [&>h2]:font-semibold [&>h2]:tracking-tight [&>h3]:mb-2 [&>h3]:mt-6 [&>h3]:text-xl [&>h3]:font-semibold [&>p]:mb-4 [&>p]:leading-relaxed [&>ul]:mb-4 [&>ul]:list-disc [&>ul]:pl-6 [&>ul>li]:mb-2 [&>code]:rounded [&>code]:bg-muted [&>code]:px-1 [&>code]:py-0.5 [&>code]:text-sm [&>pre]:mb-4 [&>pre]:rounded-lg [&>pre]:bg-muted [&>pre]:p-4 [&>pre>code]:bg-transparent [&>pre>code]:p-0 [&>blockquote]:border-l-4 [&>blockquote]:border-primary [&>blockquote]:pl-4 [&>blockquote]:italic">
          <Markdown remarkPlugins={[remarkGfm]}>{articleContentPart3}</Markdown>
        </div>

        {/* Module 4: Toolkit CTA Block */}
        <div className="not-prose my-10 p-6 rounded-2xl bg-gradient-to-br from-emerald-600/20 to-teal-500/10 border border-border">
          <h3 className="text-2xl font-bold mb-2">Build Better Remote Teams With a Shared Language</h3>
          <p className="text-muted-foreground mb-4">
            Whether you're documenting workflows, improving onboarding, or building an internal AI assistant—standardized definitions help everyone move faster with less friction.
          </p>
          <div className="flex flex-wrap gap-3">
            <Link href="/definitions" className="px-4 py-2 rounded-lg bg-emerald-500 text-white font-semibold hover:bg-emerald-600 transition">Explore Definitions</Link>
            <Link href="/knowledge-graph/api" className="px-4 py-2 rounded-lg border border-border hover:bg-accent transition">View API Docs</Link>
            <Link href="/knowledge-graph" className="px-4 py-2 rounded-lg border border-border hover:bg-accent transition">Visual Knowledge Graph</Link>
          </div>
        </div>

        <div className="prose prose-lg max-w-none dark:prose-invert [&>h1]:mb-4 [&>h1]:text-3xl [&>h1]:font-semibold [&>h1]:tracking-tight [&>h2]:mb-3 [&>h2]:mt-8 [&>h2]:text-2xl [&>h2]:font-semibold [&>h2]:tracking-tight [&>h3]:mb-2 [&>h3]:mt-6 [&>h3]:text-xl [&>h3]:font-semibold [&>p]:mb-4 [&>p]:leading-relaxed [&>ul]:mb-4 [&>ul]:list-disc [&>ul]:pl-6 [&>ul>li]:mb-2 [&>code]:rounded [&>code]:bg-muted [&>code]:px-1 [&>code]:py-0.5 [&>code]:text-sm [&>pre]:mb-4 [&>pre]:rounded-lg [&>pre]:bg-muted [&>pre]:p-4 [&>pre>code]:bg-transparent [&>pre>code]:p-0 [&>blockquote]:border-l-4 [&>blockquote]:border-primary [&>blockquote]:pl-4 [&>blockquote]:italic">
          <Markdown remarkPlugins={[remarkGfm]}>{articleContentPart4}</Markdown>
        </div>

        {/* Module 5: Final CTA Block */}
        <div className="not-prose my-10">
          <hr className="border-border mb-8" />
          <h3 className="text-2xl font-semibold mb-4">🚀 Ready to Use the Remote Work Knowledge Graph?</h3>
          <p className="mb-4 text-muted-foreground">
            Here are the best entry points:
          </p>
          <ul className="space-y-2 mb-6">
            <li>
              <strong>Browse all 105+ definitions →</strong> <Link href="/definitions" className="text-primary hover:underline">/definitions</Link>
            </li>
            <li>
              <strong>Explore the interactive Knowledge Graph →</strong> <Link href="/knowledge-graph" className="text-primary hover:underline">/knowledge-graph</Link>
            </li>
            <li>
              <strong>Integrate the dataset via API →</strong> <Link href="/knowledge-graph/api" className="text-primary hover:underline">/knowledge-graph/api</Link>
            </li>
          </ul>
          <p className="text-muted-foreground">
            Want to partner with us?
          </p>
          <p>
            Email <strong>hello@workanywhere.pro</strong> to join early adopters (ATS, HR tools, AI teams).
          </p>
        </div>

        <section className="mt-8 rounded-xl border bg-card p-4">
          <h2 className="mb-2 text-lg font-semibold">
            Browse remote jobs on WorkAnywhere.pro
          </h2>
          <p className="mb-3 text-sm text-muted-foreground">
            Ready to put this guide into action? Explore curated remote roles and find your next opportunity.
          </p>
          <Link
            href="/"
            className="inline-flex items-center rounded-md border px-3 py-1.5 text-sm font-medium hover:bg-accent"
          >
            View Remote Jobs
          </Link>
        </section>
      </article>
    </main>
  );
}

