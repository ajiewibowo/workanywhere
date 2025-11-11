import { Metadata } from "next";
import { getSiteUrl } from "@/lib/site";

export const metadata: Metadata = {
  title: "About WorkAnywhere.pro",
  description: "Learn about WorkAnywhere.pro — your trusted remote job aggregator built by Ajie Wibowo.",
};

export default function AboutPage() {
  const baseUrl = getSiteUrl();
  
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "WebPage",
    "name": "About WorkAnywhere.pro",
    "description": "WorkAnywhere.pro helps professionals discover verified remote job opportunities from multiple trusted sources.",
    "url": `${baseUrl}/about`,
  };

  return (
    <main className="container max-w-3xl mx-auto py-12 px-4">
      <script
        type="application/ld+json"
        suppressHydrationWarning
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <h1 className="text-3xl font-bold mb-4">About WorkAnywhere.pro</h1>
      <p className="text-muted-foreground mb-4">
        WorkAnywhere.pro helps professionals discover verified remote job opportunities
        across the globe by aggregating data from trusted job sources like Remotive,
        RemoteOK, WeWorkRemotely, and ATS providers such as Greenhouse and Ashby.
      </p>
      <p className="text-muted-foreground mb-4">
        This project is built by <strong>Ajie Wibowo</strong> as part of a mission
        to make remote work accessible and transparent for everyone.
      </p>
      <p className="text-muted-foreground">
        Data sources include verified APIs and public job listings, updated daily through
        automated enrichment pipelines.
      </p>
    </main>
  );
}

