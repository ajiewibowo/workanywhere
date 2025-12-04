// lib/tools/schema/software-application.ts
// JSON-LD builder for SoftwareApplication schema

export function softwareApplicationSchema({
  name,
  description,
  slug,
}: {
  name: string;
  description: string;
  slug: string;
}) {
  return {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    "name": name,
    "applicationCategory": "WebApplication",
    "operatingSystem": "All",
    "description": description,
    "url": `https://www.workanywhere.pro/tools/${slug}`,
  };
}
