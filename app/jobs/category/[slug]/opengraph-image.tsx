// app/jobs/category/[slug]/opengraph-image.tsx
import { ImageResponse } from "next/og";
import { JOB_CATEGORIES } from "@/data/jobCategories";
import { humanizeCategorySlug } from "@/lib/jobs/categoryHelpers";

export const runtime = "edge";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

type Props = {
  params: Promise<{ slug: string }>;
};

export default async function CategoryOgImage({ params }: Props) {
  const { slug } = await params;

  const human = JOB_CATEGORIES.includes(slug)
    ? humanizeCategorySlug(slug)
    : "Remote Jobs";

  // versi super minimal: 1 div, 1 text node
  return new ImageResponse(
    (
      <div
        style={{
          display: "flex",          // WAJIB
          alignItems: "center",
          justifyContent: "center",
          width: "100%",
          height: "100%",
          backgroundColor: "#0f172a",
          color: "#e5e7eb",
          fontSize: 64,
          fontWeight: 700,
        }}
      >
        Remote {human} Jobs
      </div>
    ),
    size,
  );
}
