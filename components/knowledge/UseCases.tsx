"use client";

import { Section } from "./Section";
import { Brain, Users, FileText, Bot, GraduationCap } from "lucide-react";

interface UseCasesProps {
  id?: string;
}

const useCases = [
  {
    icon: Brain,
    title: "LLM Grounding Dataset",
    description: "Provides reliable context for AI assistants",
  },
  {
    icon: Users,
    title: "HR & ATS Tooltips",
    description: "Embed definitions inside onboarding & policy pages",
  },
  {
    icon: FileText,
    title: "Documentation Systems",
    description: "Notion, Confluence, Slite integrations",
  },
  {
    icon: Bot,
    title: "RAG / AI Assistants",
    description: "Perfect structured dataset for retrieval",
  },
  {
    icon: GraduationCap,
    title: "Training Remote Teams",
    description: "Universal remote-work handbook",
  },
];

export function UseCases({ id }: UseCasesProps) {
  return (
    <Section id={id} className="bg-muted/30">
      <div className="text-center">
        <h2 className="text-3xl font-bold tracking-tight text-foreground md:text-4xl">
          Built for Remote Teams, HR Tools, and LLM Integrations
        </h2>

        <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {useCases.map((useCase) => (
            <div
              key={useCase.title}
              className="rounded-2xl border border-border bg-card p-6 text-left transition-all hover:shadow-lg"
            >
              <useCase.icon className="h-8 w-8 text-primary" />
              <h3 className="mt-4 text-lg font-semibold text-foreground">
                {useCase.title}
              </h3>
              <p className="mt-2 text-sm text-muted-foreground">
                {useCase.description}
              </p>
            </div>
          ))}
        </div>
      </div>
    </Section>
  );
}
