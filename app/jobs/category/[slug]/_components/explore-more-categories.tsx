import Link from "next/link";
import { JOB_CATEGORIES } from "@/data/jobCategories";
import { humanizeCategorySlug } from "@/lib/jobs/categoryHelpers";
import { createServerClient } from "@/lib/supabase/server";

interface ExploreMoreCategoriesProps {
  currentSlug: string;
  hideEmptyCategories?: boolean;
}

interface CategoryWithCount {
  slug: string;
  label: string;
  jobCount: number;
}

/**
 * Get job counts for multiple category slugs
 * Uses the same query logic as the category jobs page
 */
async function getCategoriesWithCounts(
  slugs: string[]
): Promise<CategoryWithCount[]> {
  const supabase = createServerClient();

  // Fetch job counts for all slugs in parallel
  const countPromises = slugs.map(async (slug) => {
    const { count, error } = await supabase
      .from("jobs")
      .select("id", { count: "exact", head: true })
      .not("slug", "is", null)
      .or("is_duplicate_of_ats.is.null,is_duplicate_of_ats.eq.false")
      .contains("categories", [slug]);

    if (error) {
      console.error(
        `[ExploreMoreCategories] Error fetching count for ${slug}:`,
        error
      );
      return {
        slug,
        label: humanizeCategorySlug(slug),
        jobCount: 0,
      };
    }

    return {
      slug,
      label: humanizeCategorySlug(slug),
      jobCount: count || 0,
    };
  });

  return Promise.all(countPromises);
}

export async function ExploreMoreCategories({
  currentSlug,
  hideEmptyCategories = false,
}: ExploreMoreCategoriesProps) {
  // Get candidate categories (exclude current)
  const candidateCategories = JOB_CATEGORIES.filter(
    (cat) => cat !== currentSlug
  ).slice(0, 6);

  if (candidateCategories.length === 0) {
    return null;
  }

  let displayCategories: CategoryWithCount[];

  if (hideEmptyCategories) {
    // Fetch counts and filter out empty categories
    const categoriesWithCounts = await getCategoriesWithCounts(
      candidateCategories
    );
    displayCategories = categoriesWithCounts.filter((cat) => cat.jobCount > 0);

    // If no categories have jobs, hide the entire section
    if (displayCategories.length === 0) {
      return null;
    }
  } else {
    // No filtering, just map to expected format
    displayCategories = candidateCategories.map((slug) => ({
      slug,
      label: humanizeCategorySlug(slug),
      jobCount: 0, // Not needed when not filtering
    }));
  }

  return (
    <aside className="mt-10 border-t pt-6">
      <h2 className="font-semibold mb-3 text-lg">
        Explore More Remote Categories
      </h2>
      <ul className="flex flex-wrap gap-3">
        {displayCategories.map((cat) => (
          <li key={cat.slug}>
            <Link
              href={`/jobs/category/${cat.slug}`}
              className="text-blue-600 hover:underline dark:text-blue-400"
            >
              {cat.label} Remote Jobs
            </Link>
          </li>
        ))}
      </ul>
    </aside>
  );
}
