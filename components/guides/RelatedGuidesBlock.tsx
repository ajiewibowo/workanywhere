import Link from "next/link";

interface RelatedGuidesBlockProps {
  guides: {
    slug: string;
    title: string;
    description: string;
  }[];
}

/**
 * Displays a list of related guides with a divider and heading.
 * Renders nothing if no guides are provided.
 */
export function RelatedGuidesBlock({ guides }: RelatedGuidesBlockProps) {
  // Don't render anything if there are no related guides
  if (!guides || guides.length === 0) {
    return null;
  }

  return (
    <>
      <hr className="my-10 border-border/40" />

      <section>
        <h2 className="mb-4 text-xl font-semibold">Related Guides</h2>

        <ul className="space-y-2">
          {guides.map((guide) => (
            <li key={guide.slug}>
              <Link
                href={`/guides/${guide.slug}`}
                className="text-primary hover:underline"
              >
                {guide.title}
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <hr className="my-10 border-border/40" />
    </>
  );
}
