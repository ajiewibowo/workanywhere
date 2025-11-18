import { Section } from "./Section";
import {
  Accordion,
  AccordionItem,
  AccordionTrigger,
  AccordionContent,
} from "@/app/components/ui/accordion";

interface FaqProps {
  id?: string;
}

const faqs = [
  {
    question: "What is the WorkAnywhere.pro Remote Work Knowledge Graph?",
    answer:
      "It's a curated, structured dataset of remote work concepts, definitions, and best practices. Each term includes a human-written definition, related concepts, and a canonical URL, so your tools and AI systems can speak a consistent language about remote work.",
  },
  {
    question: "Who is the Knowledge Graph designed for?",
    answer:
      "It's built for remote-first teams, HR and PeopleOps leaders, SaaS products (ATS, onboarding, LMS), documentation owners, and anyone building AI assistants or RAG systems that need reliable remote work terminology.",
  },
  {
    question: "Can I use this with my HR or ATS tools?",
    answer:
      "Yes. You can use the API to power inline tooltips, glossaries, and policy explanations inside HR portals, ATS dashboards, onboarding flows, or internal wikis. Each definition comes with a stable slug and URL so you can safely link to it from your product.",
  },
  {
    question: "Can I use this dataset with LLMs or AI assistants?",
    answer:
      "Yes. The Knowledge Graph is designed to be LLM-friendly. You can use it as grounding data for internal AI assistants, RAG systems, or chatbots that answer questions about remote work, async communication, and distributed teams.",
  },
  {
    question: "Is the Knowledge Graph API free to use?",
    answer:
      "Right now the API is available on a limited basis while we work with early adopters. If you'd like to use it in production or at scale, please contact us to discuss access, partnership options, and pricing.",
  },
];

export function Faq({ id }: FaqProps) {
  return (
    <Section id={id ?? "faq"}>
      <div className="mx-auto max-w-3xl">
        <h2 className="text-3xl font-bold tracking-tight text-foreground md:text-4xl text-center">
          Frequently Asked Questions
        </h2>

        <div className="mt-12">
          <Accordion type="single" collapsible className="space-y-0">
            {faqs.map((faq, index) => (
              <AccordionItem key={index} value={`faq-${index}`}>
                <AccordionTrigger className="text-left font-semibold text-foreground">
                  {faq.question}
                </AccordionTrigger>
                <AccordionContent className="text-base leading-relaxed">
                  {faq.answer}
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </div>
      </div>
    </Section>
  );
}

