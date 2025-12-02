export type RoleJsonLdInput = {
  slug: string;
  title: string;
  description: string;
  skills: string[];
  salaryMin?: number;
  salaryMax?: number;
  currency?: string; // default "USD"
  remoteFriendly?: boolean;
  categoryLabel?: string; // e.g. "Software Engineering"
};

export function getRoleJsonLd(input: RoleJsonLdInput): any[] {
  const {
    slug,
    title,
    description,
    skills,
    salaryMin,
    salaryMax,
    currency = "USD",
    remoteFriendly = true,
    categoryLabel,
  } = input;

  const baseUrl = "https://workanywhere.pro";

  const breadcrumb = {
    "@type": "BreadcrumbList",
    "@context": "https://schema.org",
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
        name: "Remote Jobs",
        item: `${baseUrl}/remote-jobs`,
      },
      {
        "@type": "ListItem",
        position: 3,
        name: title,
        item: `${baseUrl}/remote-jobs/${slug}`,
      },
    ],
  };

  const occupation: any = {
    "@context": "https://schema.org",
    "@type": "Occupation",
    name: title,
    description,
    skills: skills.map((s) => ({ "@type": "DefinedTerm", name: s })),
    occupationalCategory: categoryLabel ?? "Software Engineering",
    jobLocationType: remoteFriendly ? "TELECOMMUTE" : undefined,
  };

  if (salaryMin && salaryMax) {
    occupation.estimatedSalary = {
      "@type": "MonetaryAmountDistribution",
      currency,
      lowPrice: salaryMin,
      highPrice: salaryMax,
    };
  }

  const faq = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: [
      {
        "@type": "Question",
        name: `Is ${title.replace(" Jobs", "")} a remote-friendly role?`,
        acceptedAnswer: {
          "@type": "Answer",
          text: "Yes, this role focuses on remote-friendly positions from verified companies listed on WorkAnywhere.pro.",
        },
      },
      {
        "@type": "Question",
        name: `What skills are important for a ${title.replace(" Jobs", "")}?`,
        acceptedAnswer: {
          "@type": "Answer",
          text: `Key skills for this role typically include ${skills.slice(0, 5).join(", ")}.`,
        },
      },
    ],
  };

  return [breadcrumb, occupation, faq];
}
