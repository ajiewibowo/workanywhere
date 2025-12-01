import type { ProgrammaticPageConfig } from "../types";

/**
 * Build structured data (JSON-LD) untuk programmatic pages
 * Menggunakan Schema.org CollectionPage dengan ItemList
 */
export function buildProgrammaticStructuredData(
  config: ProgrammaticPageConfig
): Record<string, any> {
  const url = config.canonicalUrl ?? "";
  const name = config.title;
  const description = config.description;

  return {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name,
    description,
    url,
    mainEntity: {
      "@type": "ItemList",
      name,
      description,
      itemListElement: [], // untuk sekarang kosong, nanti bisa diisi job items sungguhan
    },
  };
}

