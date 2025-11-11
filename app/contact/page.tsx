import { Metadata } from "next";
import { getSiteUrl } from "@/lib/site";

export const metadata: Metadata = {
  title: "Contact WorkAnywhere.pro",
  description: "Contact WorkAnywhere.pro for partnerships, support, or press inquiries.",
};

export default function ContactPage() {
  const baseUrl = getSiteUrl();
  
  const contactJsonLd = {
    "@context": "https://schema.org",
    "@type": "ContactPage",
    "name": "Contact WorkAnywhere.pro",
    "description": "Contact WorkAnywhere.pro for partnerships, support, or press inquiries.",
    "url": `${baseUrl}/contact`,
    "contactPoint": {
      "@type": "ContactPoint",
      "email": "contact@workanywhere.pro",
      "contactType": "customer support",
    },
  };

  return (
    <main className="container max-w-3xl mx-auto py-12 px-4">
      <script
        type="application/ld+json"
        suppressHydrationWarning
        dangerouslySetInnerHTML={{ __html: JSON.stringify(contactJsonLd) }}
      />
      <h1 className="text-3xl font-bold mb-4">Contact Us</h1>
      <p className="text-muted-foreground mb-4">
        For partnership, support, or media inquiries, reach out to:
      </p>
      <p className="text-lg font-medium">
        📧{" "}
        <a
          href="mailto:contact@workanywhere.pro"
          className="text-blue-600 hover:underline dark:text-blue-400"
        >
          contact@workanywhere.pro
        </a>
      </p>
      <p className="text-muted-foreground mt-6">
        We aim to respond to all inquiries within 24–48 hours.
      </p>
    </main>
  );
}

