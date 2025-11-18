import { Metadata } from "next";
import { Hero } from "@/components/knowledge/Hero";
import { StickyNav } from "@/components/knowledge/StickyNav";
import { WhyItMatters } from "@/components/knowledge/WhyItMatters";
import { Categories } from "@/components/knowledge/Categories";
import { ApiExample } from "@/components/knowledge/ApiExample";
import { UseCases } from "@/components/knowledge/UseCases";
import { HowItWorks } from "@/components/knowledge/HowItWorks";
import { WhyUs } from "@/components/knowledge/WhyUs";
import { Faq } from "@/components/knowledge/Faq";
import { FinalCta } from "@/components/knowledge/FinalCta";
import { getAllDefinitions } from "@/data/definitions";

export const metadata: Metadata = {
  title: "Remote Work Knowledge Graph — WorkAnywhere.pro",
  description:
    "The world's most complete LLM-ready remote work knowledge graph with 105+ interconnected definitions, categories, and an API-ready JSON dataset.",
  openGraph: {
    title: "Remote Work Knowledge Graph — WorkAnywhere.pro",
    description:
      "105+ interconnected remote work concepts, fully structured and LLM-ready.",
    url: "https://www.workanywhere.pro/knowledge-graph",
    type: "website",
  },
};

export default function KnowledgeGraphPage() {
  const definitions = getAllDefinitions();
  const definitionsCount = definitions.length;

  const webPageSchema = {
    "@context": "https://schema.org",
    "@type": "WebPage",
    name: "Remote Work Knowledge Graph",
    url: "https://www.workanywhere.pro/knowledge-graph",
    description:
      "The world's most complete LLM-ready remote work knowledge graph with 105+ interconnected definitions, categories, and an API-ready JSON dataset.",
    isPartOf: {
      "@type": "WebSite",
      name: "WorkAnywhere.pro",
      url: "https://www.workanywhere.pro",
    },
  };

  const datasetSchema = {
    "@context": "https://schema.org",
    "@type": "Dataset",
    name: "WorkAnywhere.pro Remote Work Knowledge Graph",
    description:
      "A curated dataset of 105+ interconnected remote work definitions, concepts, and operational frameworks, designed for HR tools, documentation systems, and LLM integrations.",
    creator: {
      "@type": "Organization",
      name: "WorkAnywhere.pro",
      url: "https://www.workanywhere.pro",
    },
    license: "https://creativecommons.org/licenses/by-sa/4.0/",
    url: "https://www.workanywhere.pro/knowledge-graph",
    sameAs: ["https://www.workanywhere.pro/definitions"],
    variableMeasured: [
      "Remote work concepts",
      "Async communication standards",
      "Documentation culture",
      "Hiring and HR operations",
      "Remote operations and security",
      "Culture and collaboration rituals",
    ],
    numberOfItems: definitionsCount,
  };

  const knowledgeGraphFaqSchema = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: [
      {
        "@type": "Question",
        name: "What is the WorkAnywhere.pro Remote Work Knowledge Graph?",
        acceptedAnswer: {
          "@type": "Answer",
          text: "It's a curated, structured dataset of remote work concepts, definitions, and best practices. Each term includes a human-written definition, related concepts, and a canonical URL, so your tools and AI systems can speak a consistent language about remote work.",
        },
      },
      {
        "@type": "Question",
        name: "Who is the Knowledge Graph designed for?",
        acceptedAnswer: {
          "@type": "Answer",
          text: "It's built for remote-first teams, HR and PeopleOps leaders, SaaS products (ATS, onboarding, LMS), documentation owners, and anyone building AI assistants or RAG systems that need reliable remote work terminology.",
        },
      },
      {
        "@type": "Question",
        name: "Can I use this with my HR or ATS tools?",
        acceptedAnswer: {
          "@type": "Answer",
          text: "Yes. You can use the API to power inline tooltips, glossaries, and policy explanations inside HR portals, ATS dashboards, onboarding flows, or internal wikis. Each definition comes with a stable slug and URL so you can safely link to it from your product.",
        },
      },
      {
        "@type": "Question",
        name: "Can I use this dataset with LLMs or AI assistants?",
        acceptedAnswer: {
          "@type": "Answer",
          text: "Yes. The Knowledge Graph is designed to be LLM-friendly. You can use it as grounding data for internal AI assistants, RAG systems, or chatbots that answer questions about remote work, async communication, and distributed teams.",
        },
      },
      {
        "@type": "Question",
        name: "Is the Knowledge Graph API free to use?",
        acceptedAnswer: {
          "@type": "Answer",
          text: "Right now the API is available on a limited basis while we work with early adopters. If you'd like to use it in production or at scale, please contact us to discuss access, partnership options, and pricing.",
        },
      },
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        suppressHydrationWarning
        dangerouslySetInnerHTML={{ __html: JSON.stringify(webPageSchema) }}
      />
      <script
        type="application/ld+json"
        suppressHydrationWarning
        dangerouslySetInnerHTML={{ __html: JSON.stringify(datasetSchema) }}
      />
      <script
        type="application/ld+json"
        suppressHydrationWarning
        dangerouslySetInnerHTML={{ __html: JSON.stringify(knowledgeGraphFaqSchema) }}
      />

      <Hero />
      <StickyNav />

      <main>
        <WhyItMatters id="overview" />
        <Categories id="taxonomy" />
        <ApiExample id="api" />
        <UseCases id="use-cases" />
        <HowItWorks id="how-it-works" />
        <WhyUs id="why-us" />
        <Faq id="faq" />
        <FinalCta id="final-cta" />
      </main>
    </>
  );
}
