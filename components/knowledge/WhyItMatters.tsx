"use client";

import { Section } from "./Section";

interface WhyItMattersProps {
  id?: string;
}

export function WhyItMatters({ id }: WhyItMattersProps) {
  return (
    <Section id={id}>
      <div className="mx-auto max-w-4xl text-center">
        <h2 className="text-3xl font-bold tracking-tight text-foreground md:text-4xl">
          Remote Work Has Changed. Documentation Hasn&apos;t.
        </h2>
        <p className="mt-6 text-lg leading-relaxed text-muted-foreground">
          Remote-first companies rely on dozens of new standards: async rituals, writing culture, distributed ops, hiring frameworks, trust indexes, and more. But the information is scattered and inconsistent. WorkAnywhere.pro Knowledge Graph unifies everything into a clear, structured, machine-readable framework used by teams, HR tools, ATS, documentation systems, and LLM integrations.
        </p>
      </div>
    </Section>
  );
}
