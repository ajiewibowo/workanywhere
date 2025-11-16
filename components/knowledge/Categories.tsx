"use client";

import { Section } from "./Section";

interface CategoriesProps {
  id?: string;
}

const categories = [
  { emoji: "🌐", name: "Core Remote Work Concepts" },
  { emoji: "⏱️", name: "Async Work & Documentation" },
  { emoji: "👥", name: "Hiring, HR & People Operations" },
  { emoji: "🛡️", name: "Operations, IT & Security" },
  { emoji: "💬", name: "Culture, Rituals & Collaboration" },
  { emoji: "📘", name: "Other Remote Work Terms" },
];

const stats = [
  { value: "105", label: "definitions" },
  { value: "300+", label: "semantic relationships" },
  { value: "5", label: "high-level categories" },
  { value: "LLM-ready", label: "JSON feed" },
  { value: "60+", label: "cross-linked remote guides" },
];

export function Categories({ id }: CategoriesProps) {
  return (
    <Section id={id} className="bg-muted/30">
      <div className="text-center">
        <h2 className="text-3xl font-bold tracking-tight text-foreground md:text-4xl">
          A Fully Interconnected Remote Work Taxonomy
        </h2>

        <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {categories.map((category) => (
            <div
              key={category.name}
              className="rounded-2xl border border-border bg-card p-6 text-left transition-colors hover:bg-card/80"
            >
              <span className="text-2xl">{category.emoji}</span>
              <h3 className="mt-3 text-lg font-semibold text-foreground">
                {category.name}
              </h3>
            </div>
          ))}
        </div>

        <div className="mt-16 grid gap-6 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5">
          {stats.map((stat) => (
            <div key={stat.label} className="text-center">
              <div className="text-3xl font-bold text-primary">{stat.value}</div>
              <div className="mt-1 text-sm text-muted-foreground">
                {stat.label}
              </div>
            </div>
          ))}
        </div>
      </div>
    </Section>
  );
}
