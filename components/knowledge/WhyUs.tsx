"use client";

import { Section } from "./Section";
import { Globe, Cpu, Shield } from "lucide-react";

interface WhyUsProps {
  id?: string;
}

const features = [
  {
    icon: Globe,
    title: "Remote-first expertise",
    description:
      "Built by practitioners who understand the nuances of distributed work",
  },
  {
    icon: Cpu,
    title: "LLM-friendly from day one",
    description:
      "Structured data designed specifically for machine consumption",
  },
  {
    icon: Shield,
    title: "Zero noise — fully human-curated content",
    description:
      "Every definition verified and maintained by domain experts",
  },
];

export function WhyUs({ id }: WhyUsProps) {
  return (
    <Section id={id} className="bg-muted/30">
      <div className="text-center">
        <h2 className="text-3xl font-bold tracking-tight text-foreground md:text-4xl">
          Why WorkAnywhere.pro?
        </h2>

        <div className="mt-12 grid gap-8 md:grid-cols-3">
          {features.map((feature) => (
            <div key={feature.title} className="text-center">
              <feature.icon className="mx-auto h-10 w-10 text-primary" />
              <h3 className="mt-4 text-lg font-semibold text-foreground">
                {feature.title}
              </h3>
              <p className="mt-2 text-sm text-muted-foreground">
                {feature.description}
              </p>
            </div>
          ))}
        </div>
      </div>
    </Section>
  );
}
