export function generateGuideSchemas({
  slug,
  title,
  description,
  publishedAt,
  updatedAt,
  headings,
}: {
  slug: string;
  title: string;
  description: string;
  publishedAt: string;
  updatedAt: string;
  headings: { id: string; text: string }[];
}): any[] {
  const baseUrl = "https://www.workanywhere.pro";
  const guideUrl = `${baseUrl}/guides/${slug}`;

  // A. Article Schema
  const articleSchema = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: title,
    description: description,
    datePublished: publishedAt,
    dateModified: updatedAt,
    mainEntityOfPage: {
      "@type": "WebPage",
      "@id": guideUrl,
    },
    author: {
      "@type": "Organization",
      name: "WorkAnywhere Editorial",
    },
    publisher: {
      "@type": "Organization",
      name: "WorkAnywhere.pro",
      logo: {
        "@type": "ImageObject",
        url: `${baseUrl}/favicon-512x512.png`,
      },
    },
  };

  // B. BreadcrumbList Schema
  const breadcrumbSchema = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      {
        "@type": "ListItem",
        position: 1,
        name: "Home",
        item: baseUrl,
      },
      {
        "@type": "ListItem",
        position: 2,
        name: "Guides",
        item: `${baseUrl}/guides`,
      },
      {
        "@type": "ListItem",
        position: 3,
        name: title,
        item: guideUrl,
      },
    ],
  };

  // C. FAQ Schema (auto-extracted from headings)
  const schemaArray: any[] = [articleSchema, breadcrumbSchema];

  if (headings && headings.length > 0) {
    // Extract top-level H2/H3 sections, max 5 items
    const faqItems = headings
      .filter((h) => h.text && h.text.trim().length > 0)
      .slice(0, 5)
      .map((heading) => ({
        "@type": "Question",
        name: heading.text,
        acceptedAnswer: {
          "@type": "Answer",
          text: heading.text,
        },
      }));

    if (faqItems.length > 0) {
      const faqSchema = {
        "@context": "https://schema.org",
        "@type": "FAQPage",
        mainEntity: faqItems,
      };
      schemaArray.push(faqSchema);
    }
  }

  // D. WebPage Schema
  const webPageSchema = {
    "@context": "https://schema.org",
    "@type": "WebPage",
    name: title,
    description: description,
    url: guideUrl,
  };
  schemaArray.push(webPageSchema);

  // Return the array of schema objects
  return schemaArray;
}
