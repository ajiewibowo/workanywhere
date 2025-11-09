import type { Metadata } from "next";
import Link from "next/link";
import { Rss, ExternalLink } from "lucide-react";
import { Card } from "@/app/components/ui/card";
import { Button } from "@/app/components/ui/button";
import {
  Accordion,
  AccordionItem,
  AccordionTrigger,
  AccordionContent,
} from "@/app/components/ui/accordion";
import { CopyButton } from "./_components/CopyButton";

export const metadata: Metadata = {
  title: "WorkAnywhere.pro RSS Feeds",
  description: "Subscribe to WorkAnywhere.pro public RSS feeds for fresh, curated remote jobs.",
};

const categoryFeeds = [
  {
    emoji: "💻",
    name: "Developer",
    description: "New developer-focused remote jobs — from front-end to backend to fullstack.",
    url: "https://workanywhere.pro/rss/developer.xml",
  },
  {
    emoji: "👨‍💻",
    name: "Engineer",
    description: "Engineering roles across backend, platform, infra, and general SWE positions.",
    url: "https://workanywhere.pro/rss/engineer.xml",
  },
  {
    emoji: "🖌️",
    name: "Frontend",
    description: "Roles focused on React, Next.js, Vue, and front-of-the-stack work.",
    url: "https://workanywhere.pro/rss/frontend.xml",
  },
  {
    emoji: "⚙️",
    name: "Backend",
    description: "Backend and API-heavy roles: Node, Go, Python, Java, etc.",
    url: "https://workanywhere.pro/rss/backend.xml",
  },
  {
    emoji: "🔧",
    name: "Fullstack",
    description: "Fullstack roles where you'll touch both UI and backend.",
    url: "https://workanywhere.pro/rss/fullstack.xml",
  },
  {
    emoji: "🎨",
    name: "Design",
    description: "Product design, UI/UX, brand, and marketing design roles.",
    url: "https://workanywhere.pro/rss/design.xml",
  },
  {
    emoji: "📊",
    name: "Data & AI",
    description: "Data engineers, analysts, scientists, and ML/AI roles.",
    url: "https://workanywhere.pro/rss/data-ai.xml",
  },
  {
    emoji: "🧭",
    name: "Product",
    description: "Product managers, product leads, and related roles.",
    url: "https://workanywhere.pro/rss/product.xml",
  },
  {
    emoji: "📢",
    name: "Marketing",
    description: "Growth, performance, content, and digital marketing roles.",
    url: "https://workanywhere.pro/rss/marketing.xml",
  },
  {
    emoji: "🎯",
    name: "Sales",
    description: "Outbound, inbound, account executives, and sales leadership roles.",
    url: "https://workanywhere.pro/rss/sales.xml",
  },
  {
    emoji: "🎧",
    name: "Customer Support",
    description: "Customer support and success roles across time zones.",
    url: "https://workanywhere.pro/rss/support.xml",
  },
  {
    emoji: "🚀",
    name: "Senior Only",
    description: "Senior, lead, and principal-level roles only.",
    url: "https://workanywhere.pro/rss/senior.xml",
  },
];

const rssReaders = [
  {
    name: "Feedly",
    emoji: "📖",
    description: "The most popular RSS reader with great web and mobile apps.",
    url: "https://feedly.com/",
  },
  {
    name: "Inoreader",
    emoji: "📰",
    description: "Powerful RSS reader with filtering, rules, and power-user features.",
    url: "https://www.inoreader.com/",
  },
  {
    name: "NewsBlur",
    emoji: "📡",
    description: "A social RSS reader with training and personalization.",
    url: "https://www.newsblur.com/",
  },
  {
    name: "Browser Extensions",
    emoji: "🌐",
    description: "Many browsers support RSS via simple extensions — perfect if you want something lightweight.",
    url: "https://www.google.com/search?q=rss+reader+browser+extension",
  },
];

const faqs = [
  {
    question: "How often are the RSS feeds updated?",
    answer:
      "Our main pipeline runs daily. As new jobs are scraped, deduplicated, enriched, and cleaned, the RSS feeds are refreshed automatically.",
  },
  {
    question: "Do I need an account to use the feeds?",
    answer: "No. RSS feeds are completely free and don't require an account or email.",
  },
  {
    question: "Can I subscribe to multiple category feeds?",
    answer:
      "Absolutely. You can subscribe to as many feeds as you want — for example, \"Developer + Senior + Data & AI\".",
  },
  {
    question: "What information is included in each feed item?",
    answer:
      "Each item includes the job title, company name, location, posting date, and a short description. The link takes you to the full job page on WorkAnywhere.pro with complete details.",
  },
  {
    question: "Are the feeds really free?",
    answer:
      "Yes. All current RSS feeds are free to use. We may add paid API access in the future, but RSS feeds for job seekers will stay free.",
  },
];

export default function RssPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-10 md:py-16">
      <div className="space-y-10 md:space-y-12">
        {/* Hero Section */}
        <div className="space-y-3">
          <div className="flex items-center gap-3 flex-col sm:flex-row">
            <Rss className="h-8 w-8 text-primary shrink-0 sm:h-7 sm:w-7" />
            <h1 className="text-2xl font-semibold tracking-tight md:text-3xl">
              WorkAnywhere.pro Public RSS Feeds
            </h1>
          </div>
          <p className="max-w-2xl text-sm text-muted-foreground md:text-base">
            Stay on top of new remote jobs without refreshing job boards all day.
          </p>
          <p className="max-w-2xl text-sm text-muted-foreground md:text-base">
            Subscribe to our RSS feeds to get fresh, curated remote jobs delivered straight to your RSS reader — no email, no login, no tracking.
          </p>
          <p className="text-xs text-muted-foreground md:text-sm">
            Our nightly pipeline scrapes, deduplicates, enriches, and cleans up jobs so your feeds stay focused and fresh.
          </p>
        </div>

        {/* What is RSS? Section */}
        <Card className="rounded-2xl border border-border bg-card/60 p-6 md:p-8">
          <h2 className="text-lg font-semibold tracking-tight mb-3">
            What is RSS?
          </h2>
          <div className="space-y-3 text-sm text-muted-foreground">
            <p>
              RSS (Really Simple Syndication) is a simple way to subscribe to updates from your favorite sites.
            </p>
            <p>
              Instead of checking WorkAnywhere.pro manually, you can add our feeds to an RSS reader (like Feedly or Inoreader) and let new remote jobs show up automatically as they're posted.
            </p>
            <p className="pt-2">Perfect if you:</p>
            <ul className="list-disc list-inside space-y-1 ml-2">
              <li>Want to batch your job search into one daily session</li>
              <li>Don't want to give away your email just to stay updated</li>
              <li>Prefer a quiet, focused feed over noisy social media</li>
            </ul>
          </div>
        </Card>

        {/* All Remote Jobs Feed Section */}
        <Card className="rounded-2xl border border-border bg-card/60 p-6 md:p-8">
          <div className="space-y-4">
            <div>
              <h2 className="text-lg font-semibold tracking-tight mb-2">
                All Remote Jobs Feed
              </h2>
              <p className="text-sm text-muted-foreground">
                Get every new remote job that WorkAnywhere.pro finds and enriches across job boards and ATS sources.
              </p>
              <p className="text-sm text-muted-foreground mt-2">
                We scrape, deduplicate, enrich with AI, and clean up expired roles — you just subscribe once and let the jobs come to you.
              </p>
            </div>
            <div className="pt-2 border-t border-border">
              <label className="text-xs font-medium text-foreground mb-2 block">
                Feed URL
              </label>
              <div className="flex items-center gap-2 flex-wrap">
                <code className="flex-1 min-w-0 text-xs bg-muted px-3 py-2 rounded-lg font-mono break-all">
                  https://workanywhere.pro/rss.xml
                </code>
                <CopyButton text="https://workanywhere.pro/rss.xml" />
              </div>
            </div>
          </div>
        </Card>

        {/* Category-Specific Feeds Section */}
        <section className="space-y-6">
          <div className="space-y-2">
            <h2 className="text-xl font-semibold tracking-tight">
              Category-Specific RSS Feeds
            </h2>
            <p className="text-sm text-muted-foreground">
              Subscribe to focused feeds if you only care about certain types of roles. Each feed only includes jobs that match the category in the title.
            </p>
          </div>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {categoryFeeds.map((feed) => (
              <Card
                key={feed.name}
                className="rounded-2xl border border-border bg-card/60 p-5"
              >
                <div className="space-y-3">
                  <div className="flex items-start gap-2">
                    <span className="text-xl">{feed.emoji}</span>
                    <h3 className="text-sm font-semibold tracking-tight">
                      {feed.name}
                    </h3>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {feed.description}
                  </p>
                  <div className="pt-2 border-t border-border">
                    <div className="flex items-center gap-2 flex-wrap">
                      <code className="flex-1 min-w-0 text-xs bg-muted px-2 py-1.5 rounded font-mono break-all">
                        {feed.url}
                      </code>
                      <CopyButton text={feed.url} />
                    </div>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        </section>

        {/* Popular RSS Readers Section */}
        <section className="space-y-6">
          <h2 className="text-xl font-semibold tracking-tight">
            Popular RSS Readers
          </h2>
          <p className="text-sm text-muted-foreground">
            New to RSS? Here are a few solid options to start with:
          </p>
          <div className="grid gap-4 md:grid-cols-2">
            {rssReaders.map((reader) => (
              <Card
                key={reader.name}
                className="rounded-2xl border border-border bg-card/60 p-5 flex flex-col"
              >
                <div className="flex items-center gap-2 mb-2">
                  <span className="text-xl">{reader.emoji}</span>
                  <h3 className="text-sm font-semibold tracking-tight">
                    {reader.name}
                  </h3>
                </div>
                <p className="text-xs text-muted-foreground mb-4 flex-1">
                  {reader.description}
                </p>
                <Link
                  href={reader.url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs text-primary hover:underline cursor-pointer"
                >
                  Visit website
                  <ExternalLink className="h-3 w-3" />
                </Link>
              </Card>
            ))}
          </div>
        </section>

        {/* Why Use WorkAnywhere RSS Feeds Section */}
        <section className="space-y-6">
          <h2 className="text-xl font-semibold tracking-tight">
            Why Use WorkAnywhere RSS Feeds?
          </h2>
          <div className="space-y-4">
            <div className="space-y-1">
              <p className="text-sm font-medium">
                🔔 Instant, automated updates
              </p>
              <p className="text-sm text-muted-foreground">
                New jobs appear in your feed shortly after our nightly pipeline runs — scraping, deduping, enriching, and cleaning roles while you sleep.
              </p>
            </div>
            <div className="space-y-1">
              <p className="text-sm font-medium">
                ⚡ Cleaner, higher-quality jobs
              </p>
              <p className="text-sm text-muted-foreground">
                We remove obvious duplicates, archive old roles, and enrich postings with extra context so your feed isn't full of noise.
              </p>
            </div>
            <div className="space-y-1">
              <p className="text-sm font-medium">
                🎯 Targeted feeds that match how you work
              </p>
              <p className="text-sm text-muted-foreground">
                Subscribe only to the roles you care about — developers, designers, marketers, senior-only, or a mix of all of them.
              </p>
            </div>
            <div className="space-y-1">
              <p className="text-sm font-medium">
                🔒 Privacy-first by default
              </p>
              <p className="text-sm text-muted-foreground">
                No email required, no login, no tracking pixels — just job data in a simple machine-readable feed.
              </p>
            </div>
            <div className="space-y-1">
              <p className="text-sm font-medium">
                📱 Plays nicely with your stack
              </p>
              <p className="text-sm text-muted-foreground">
                Use our feeds with Feedly, Inoreader, automation tools (Zapier/Make/etc.), or even your own scripts for custom workflows.
              </p>
            </div>
          </div>
        </section>

        {/* FAQ Section */}
        <section className="space-y-6">
          <h2 className="text-xl font-semibold tracking-tight">
            Frequently Asked Questions
          </h2>
          <Accordion type="single" collapsible className="w-full">
            {faqs.map((faq, index) => (
              <AccordionItem key={index} value={`item-${index}`}>
                <AccordionTrigger className="text-sm font-semibold tracking-tight">
                  {faq.question}
                </AccordionTrigger>
                <AccordionContent className="text-sm text-muted-foreground">
                  {faq.answer}
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </section>

        {/* Closing CTA */}
        <Card className="rounded-2xl border border-border bg-card/60 p-6 md:p-8">
          <div className="space-y-4 text-center">
            <h2 className="text-lg font-semibold tracking-tight">
              Ready to plug remote jobs into your workflow?
            </h2>
            <p className="text-sm text-muted-foreground max-w-2xl mx-auto">
              Start with the all-jobs feed, then add a few category feeds that match your profile. Drop them into your favorite RSS reader and let the opportunities come to you — while WorkAnywhere.pro does the scraping, cleaning, and enrichment in the background.
            </p>
            <div className="pt-2">
              <Link href="/rss.xml" target="_blank" rel="noreferrer">
                <Button>
                  Subscribe to All Jobs
                </Button>
              </Link>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}

