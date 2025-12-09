// lib/programmatic/seo/role-jsonld.ts
// JSON-LD v2 generator for role pages (Occupation + WebPage + Breadcrumb + mini JobPosting list)

import type { NormalizedJob } from "../data/job-normalizer";

export type RoleJsonLdInput = {
  slug: string;
  roleName: string;
  summary?: string | null;
  metrics?: {
    salaryLow?: number | null;
    salaryHigh?: number | null;
    salaryMedian?: number | null;
    activeRoles?: number | null;
    jobsLast30d?: number | null;
    remoteStatus?: string | null;
    trendLabel?: string | null;
  };
  skills?: string[] | null;
  jobs?: NormalizedJob[] | null;
};

export function buildRoleJsonLd(input: RoleJsonLdInput): string {
  const baseUrl = "https://workanywhere.pro";
  const url = `${baseUrl}/remote-jobs/${input.slug}`;

  const description =
    input.summary ||
    `Remote ${input.roleName} jobs from global companies, with salary insights and market demand.`;

  const skills = (input.skills || []).filter(Boolean);

  const occupation: any = {
    "@type": "Occupation",
    "@id": `${url}#occupation`,
    "name": input.roleName,
    "description": description,
    "occupationLocation": {
      "@type": "Country",
      "name": "Remote",
    },
  };

  // Salary block
  if (input.metrics?.salaryLow || input.metrics?.salaryHigh) {
    occupation.estimatedSalary = {
      "@type": "MonetaryAmount",
      "currency": "USD",
      "value": {
        "@type": "QuantitativeValue",
        ...(input.metrics.salaryLow
          ? { minValue: input.metrics.salaryLow }
          : {}),
        ...(input.metrics.salaryHigh
          ? { maxValue: input.metrics.salaryHigh }
          : {}),
      },
    };
  }

  if (skills.length > 0) {
    occupation.skills = skills;
  }

  if (input.metrics?.activeRoles) {
    occupation.occupationLocation = {
      "@type": "Country",
      "name": "Remote",
      "numberOfEmployees": input.metrics.activeRoles,
    };
  }

  const webPage = {
    "@type": "WebPage",
    "@id": `${url}#webpage`,
    "url": url,
    "name": `${input.roleName} – Remote Jobs | WorkAnywhere.pro`,
    "description": description,
    "isPartOf": {
      "@type": "WebSite",
      "name": "WorkAnywhere.pro",
      "url": baseUrl,
    },
  };

  const breadcrumb = {
    "@type": "BreadcrumbList",
    "@id": `${url}#breadcrumb`,
    "itemListElement": [
      {
        "@type": "ListItem",
        "position": 1,
        "name": "Home",
        "item": baseUrl,
      },
      {
        "@type": "ListItem",
        "position": 2,
        "name": "Remote Jobs",
        "item": `${baseUrl}/remote-jobs`,
      },
      {
        "@type": "ListItem",
        "position": 3,
        "name": input.roleName,
        "item": url,
      },
    ],
  };

  const jobPostings = buildJobPostingList(url, input.jobs || []);

  const graph = [webPage, breadcrumb, occupation, ...jobPostings];

  return JSON.stringify(
    {
      "@context": "https://schema.org",
      "@graph": graph,
    },
    null,
    2
  );
}

function buildJobPostingList(pageUrl: string, jobs: NormalizedJob[]): any[] {
  if (!jobs || jobs.length === 0) return [];

  const topJobs = jobs.slice(0, 3); // mini sample saja

  return topJobs.map((job, index) => {
    const date = job.posted_at ? new Date(job.posted_at) : null;

    return {
      "@type": "JobPosting",
      "@id": `${pageUrl}#job-${index + 1}`,
      "title": job.title,
      "description": `${job.title} at ${job.company} (remote role from WorkAnywhere.pro).`,
      "hiringOrganization": {
        "@type": "Organization",
        "name": job.company,
      },
      ...(job.location
        ? {
            jobLocation: {
              "@type": "Place",
              "address": {
                "@type": "PostalAddress",
                "addressLocality": job.location,
              },
            },
          }
        : {}),
      "employmentType": "FULL_TIME",
      "jobLocationType": "TELECOMMUTE",
      ...(date && !isNaN(date.getTime())
        ? { datePosted: date.toISOString().split("T")[0] }
        : {}),
      "applicantLocationRequirements": {
        "@type": "Country",
        "name": "Remote",
      },
      "directApply": true,
    };
  });
}
