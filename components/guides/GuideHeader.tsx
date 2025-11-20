import { type GuideFrontmatter } from "@/lib/guides/getGuide";
import { format } from "date-fns";

interface GuideHeaderProps {
  frontmatter: GuideFrontmatter;
}

export function GuideHeader({ frontmatter }: GuideHeaderProps) {
  const publishedDate = new Date(frontmatter.publishedAt);
  const updatedDate = new Date(frontmatter.updatedAt);

  return (
    <header className="mb-8">
      <h1 className="mb-3 text-3xl font-semibold tracking-tight">
        {frontmatter.title}
      </h1>
      <p className="mb-4 text-base text-muted-foreground">
        {frontmatter.description}
      </p>
      <div className="flex flex-wrap items-center gap-4 text-sm text-muted-foreground">
        <span>
          Published: {format(publishedDate, "MMMM d, yyyy")}
        </span>
        {updatedDate.getTime() !== publishedDate.getTime() && (
          <span>
            Updated: {format(updatedDate, "MMMM d, yyyy")}
          </span>
        )}
        <span>{frontmatter.readingTime} min read</span>
      </div>
    </header>
  );
}

