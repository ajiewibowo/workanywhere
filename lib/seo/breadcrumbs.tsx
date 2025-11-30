/**
 * Breadcrumbs component for SEO and navigation
 */

import Link from "next/link";

export interface BreadcrumbSegment {
  label: string;
  href?: string;
}

export interface BreadcrumbsProps {
  segments: BreadcrumbSegment[];
}

/**
 * Breadcrumbs component for SEO and navigation
 * 
 * Rules:
 * - Segments rendered with Tailwind: text-sm text-muted-foreground
 * - Separator: /
 * - Last segment: text-foreground font-medium
 * - No hard-coded text
 * - All labels resolved from data (title, company name, role name)
 */
export function Breadcrumbs({ segments }: BreadcrumbsProps) {
  if (!segments || segments.length === 0) {
    return null;
  }

  return (
    <nav 
      className="mb-6 text-sm text-muted-foreground" 
      aria-label="Breadcrumb"
      data-breadcrumb="true"
    >
      {segments.map((segment, index) => {
        const isLast = index === segments.length - 1;
        const hasHref = segment.href !== undefined && segment.href !== null;
        
        return (
          <span key={segment.href || segment.label || index}>
            {isLast ? (
              <span className="font-medium text-foreground">{segment.label}</span>
            ) : hasHref ? (
              <>
                <Link href={segment.href!} className="hover:underline">
                  {segment.label}
                </Link>
                <span className="mx-1.5">/</span>
              </>
            ) : (
              <>
                <span>{segment.label}</span>
                <span className="mx-1.5">/</span>
              </>
            )}
          </span>
        );
      })}
    </nav>
  );
}

