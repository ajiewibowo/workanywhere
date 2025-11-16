"use client";

import Link from "next/link";
import { Section, trackCta } from "./Section";

interface FinalCtaProps {
  id?: string;
}

export function FinalCta({ id }: FinalCtaProps) {
  return (
    <Section id={id}>
      <div className="mx-auto max-w-3xl text-center">
        <h2 className="text-3xl font-bold tracking-tight text-foreground md:text-4xl">
          Build Better Remote Teams With a Shared Language
        </h2>

        <div className="mt-10 flex flex-col items-center justify-center gap-4 sm:flex-row">
          <Link
            href="/definitions"
            onClick={() => trackCta("final_explore_definitions")}
            className="inline-flex h-12 items-center justify-center rounded-lg bg-primary px-8 text-base font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Explore Definitions
          </Link>
          <Link
            href="/api/llm/definitions-feed"
            onClick={() => trackCta("final_integrate_api")}
            className="inline-flex h-12 items-center justify-center rounded-lg border border-border bg-background px-8 text-base font-semibold text-foreground transition-colors hover:bg-muted"
          >
            Integrate API
          </Link>
          <Link
            href="/contact"
            onClick={() => trackCta("final_contact_partnerships")}
            className="inline-flex h-12 items-center justify-center rounded-lg border border-border bg-background px-8 text-base font-semibold text-foreground transition-colors hover:bg-muted"
          >
            Contact Partnerships
          </Link>
        </div>
      </div>
    </Section>
  );
}
