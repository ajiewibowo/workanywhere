// components/seo/CategoryItemListJsonLd.tsx
"use client";

import React from "react";
import { humanizeCategorySlug } from "@/lib/jobs/categoryHelpers";

type JobForItemList = {
  slug: string;
  title: string;
  company_name?: string | null;
  posted_at?: string | null;
};

type Props = {
  slug: string;
  jobs: JobForItemList[];
};

export function CategoryItemListJsonLd({ slug, jobs }: Props) {
  const human = humanizeCategorySlug(slug);

  const items = (jobs || []).map((job, index) => ({
    "@type": "ListItem",
    position: index + 1,
    url: `https://www.workanywhere.pro/jobs/${job.slug}`,
    name: job.title,
  }));

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: `${human} Remote Jobs`,
    itemListOrder: "https://schema.org/ItemListOrderAscending",
    numberOfItems: items.length,
    itemListElement: items,
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
    />
  );
}

