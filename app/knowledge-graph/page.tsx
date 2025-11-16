import { Metadata } from "next";
import { Hero } from "@/components/knowledge/Hero";
import { StickyNav } from "@/components/knowledge/StickyNav";
import { WhyItMatters } from "@/components/knowledge/WhyItMatters";
import { Categories } from "@/components/knowledge/Categories";
import { ApiExample } from "@/components/knowledge/ApiExample";
import { UseCases } from "@/components/knowledge/UseCases";
import { HowItWorks } from "@/components/knowledge/HowItWorks";
import { WhyUs } from "@/components/knowledge/WhyUs";
import { FinalCta } from "@/components/knowledge/FinalCta";
import { getAllDefinitions } from "@/data/definitions";

export const metadata: Metadata = {
  title: "Remote Work Knowledge Graph — WorkAnywhere",
  description:
    "The world's most complete LLM-ready remote work knowledge graph with 105+ interconnected definitions, categories, and an API-ready JSON dataset.",
  openGraph: {
    title: "Remote Work Knowledge Graph — WorkAnywhere",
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
      name: "WorkAnywhere",
      url: "https://www.workanywhere.pro",
    },
  };

  const datasetSchema = {
    "@context": "https://schema.org",
    "@type": "Dataset",
    name: "WorkAnywhere Remote Work Knowledge Graph",
    description:
      "A curated dataset of 105+ interconnected remote work definitions, concepts, and operational frameworks, designed for HR tools, documentation systems, and LLM integrations.",
    creator: {
      "@type": "Organization",
      name: "WorkAnywhere",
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

      <Hero />
      <StickyNav />

      <main>
        <WhyItMatters id="overview" />
        <Categories id="taxonomy" />
        <ApiExample id="api" />
        <UseCases id="use-cases" />
        <HowItWorks id="how-it-works" />
        <WhyUs id="why-us" />
        <FinalCta id="final-cta" />
      </main>
    </>
  );
}
