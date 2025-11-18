"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { Globe, Network, BookOpen, Users, ChevronRight, Code2 } from "lucide-react";
import { trackCta } from "./Section";

export function Hero() {
  return (
    <section className="relative overflow-hidden bg-gradient-to-b from-muted/50 to-background py-20 md:py-32">
      <div className="mx-auto max-w-6xl px-4">
        <div className="lg:grid lg:grid-cols-2 lg:gap-12 lg:items-center">
          {/* Left column: Text content */}
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease: "easeOut" }}
            className="text-center lg:text-left"
          >
            <h1 className="text-4xl font-bold tracking-tight text-foreground md:text-5xl lg:text-5xl">
              The World&apos;s Most Complete Remote Work Knowledge Graph
            </h1>
            <p className="mx-auto mt-6 max-w-3xl text-lg text-muted-foreground md:text-xl lg:mx-0">
              105+ interconnected definitions, concepts, and operational frameworks — fully structured, LLM-ready, and accessible via API.
            </p>

            <div className="mt-10 flex flex-col items-center gap-4 sm:flex-row sm:justify-center lg:justify-start">
              <Link
                href="/definitions"
                onClick={() => trackCta("hero_explore_definitions")}
                className="group inline-flex h-12 items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-emerald-500 to-teal-500 px-8 text-base font-semibold text-white transition-opacity hover:opacity-90"
              >
                Explore Definitions
                <ChevronRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
              </Link>
              <Link
                href="/knowledge-graph/api"
                onClick={() => trackCta("hero_api_for_developers")}
                className="inline-flex h-12 items-center justify-center gap-2 rounded-lg border border-border bg-background px-8 text-base font-semibold text-foreground transition-colors hover:bg-muted"
              >
                <Code2 className="h-4 w-4" />
                API for Developers
              </Link>
              <Link
                href="/contact"
                onClick={() => trackCta("hero_partner_with_us")}
                className="inline-flex h-12 items-center justify-center rounded-lg px-8 text-base font-semibold text-muted-foreground transition-colors hover:text-foreground"
              >
                Partner with Us
              </Link>
            </div>

            <p className="mt-6 text-center text-sm text-muted-foreground lg:text-left">
              For LLMs and AI assistants, you can consume this taxonomy as JSON via our public endpoint:{" "}
              <Link
                href="/llm/remote-definitions"
                className="font-mono text-xs underline underline-offset-2 hover:text-foreground"
              >
                /llm/remote-definitions
              </Link>
            </p>

            <div className="mt-12 flex flex-wrap items-center justify-center gap-6 text-sm text-muted-foreground lg:justify-start">
              <span className="flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-primary" />
                100% human-curated taxonomy
              </span>
              <span className="flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-primary" />
                LLM-structured JSON
              </span>
              <span className="flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-primary" />
                Cross-linked with 60+ remote guides
              </span>
            </div>
          </motion.div>

          {/* Right column: Visual hero card */}
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease: "easeOut", delay: 0.2 }}
            className="mt-12 lg:mt-0"
          >
            <div className="rounded-2xl border border-border bg-gradient-to-b from-background/40 to-background/10 px-6 py-8">
              <div className="text-center">
                <span className="inline-block rounded-full bg-primary/10 px-4 py-1.5 text-sm font-medium text-primary">
                  Remote Work Knowledge Graph
                </span>

                {/* Pills/tags */}
                <div className="mt-6 flex flex-wrap justify-center gap-3">
                  <span className="rounded-full border border-border bg-muted/50 px-4 py-2 text-sm font-medium text-foreground">
                    105 definitions
                  </span>
                  <span className="rounded-full border border-border bg-muted/50 px-4 py-2 text-sm font-medium text-foreground">
                    LLM-ready JSON
                  </span>
                  <span className="rounded-full border border-border bg-muted/50 px-4 py-2 text-sm font-medium text-foreground">
                    HR tools & ATS
                  </span>
                  <span className="rounded-full border border-border bg-muted/50 px-4 py-2 text-sm font-medium text-foreground">
                    Async work & documentation
                  </span>
                </div>

                {/* Graph nodes visualization */}
                <div className="mt-8 flex items-center justify-center">
                  <div className="relative">
                    {/* Central node */}
                    <div className="flex h-20 w-20 items-center justify-center rounded-full border-2 border-primary bg-muted">
                      <Network className="h-8 w-8 text-primary" />
                    </div>

                    {/* Connected nodes */}
                    <div className="absolute -left-16 -top-4 flex h-14 w-14 items-center justify-center rounded-full border border-border bg-muted">
                      <Globe className="h-6 w-6 text-muted-foreground" />
                    </div>
                    <div className="absolute -right-16 -top-4 flex h-14 w-14 items-center justify-center rounded-full border border-border bg-muted">
                      <BookOpen className="h-6 w-6 text-muted-foreground" />
                    </div>
                    <div className="absolute -bottom-6 -left-12 flex h-14 w-14 items-center justify-center rounded-full border border-border bg-muted">
                      <Users className="h-6 w-6 text-muted-foreground" />
                    </div>
                    <div className="absolute -bottom-6 -right-12 flex h-12 w-12 items-center justify-center rounded-full border border-border bg-muted">
                      <div className="h-3 w-3 rounded-full bg-primary" />
                    </div>

                    {/* Connection lines (decorative) */}
                    <div className="absolute left-1/2 top-1/2 h-px w-16 -translate-x-full -translate-y-1/2 -rotate-12 bg-border" />
                    <div className="absolute left-1/2 top-1/2 h-px w-16 -translate-y-1/2 rotate-12 bg-border" />
                    <div className="absolute left-1/2 top-1/2 h-px w-14 -translate-x-3/4 translate-y-2 rotate-45 bg-border" />
                    <div className="absolute left-1/2 top-1/2 h-px w-14 -translate-y-2 translate-x-1/4 -rotate-45 bg-border" />
                  </div>
                </div>

                <p className="mt-10 text-sm text-muted-foreground">
                  Interconnected concepts powering modern remote teams
                </p>
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
