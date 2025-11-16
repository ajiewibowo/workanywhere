"use client";

import { Section } from "./Section";

interface HowItWorksProps {
  id?: string;
}

const steps = [
  {
    number: 1,
    title: "Explore the Definitions",
    description: "Browse our comprehensive taxonomy of remote work concepts",
  },
  {
    number: 2,
    title: "Integrate the API",
    description: "Connect your tools to our LLM-ready JSON feed",
  },
  {
    number: 3,
    title: "Optional: Embed Tooltip Widget",
    description: "Coming soon",
  },
  {
    number: 4,
    title: "Enterprise Access",
    description: "Full export, versioned data, weekly updates",
  },
];

export function HowItWorks({ id }: HowItWorksProps) {
  return (
    <Section id={id}>
      <div className="text-center">
        <h2 className="text-3xl font-bold tracking-tight text-foreground md:text-4xl">
          How It Works
        </h2>

        <div className="mx-auto mt-12 max-w-4xl">
          <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-4">
            {steps.map((step) => (
              <div key={step.number} className="relative text-center">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-primary text-lg font-bold text-primary-foreground">
                  {step.number}
                </div>
                <h3 className="mt-4 text-base font-semibold text-foreground">
                  {step.title}
                </h3>
                <p className="mt-2 text-sm text-muted-foreground">
                  {step.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </Section>
  );
}
