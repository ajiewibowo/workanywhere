/**
 * Unified Typography Components for Programmatic Role Pages
 * Ensures consistent heading hierarchy and visual rhythm across all blocks
 */

interface HeadingProps {
  children: React.ReactNode;
  className?: string;
}

/**
 * Primary section heading - for main content sections
 * Usage: "Related Roles", "Salary Snapshot", major sections
 */
export function SectionHeading({ children, className = "" }: HeadingProps) {
  return (
    <h2 className={`text-xl md:text-2xl font-semibold tracking-tight text-wa-primary mb-4 md:mb-6 ${className}`}>
      {children}
    </h2>
  );
}

/**
 * Secondary heading - for subsections or card titles
 * Usage: Inside panels, sidebar blocks
 */
export function SubHeading({ children, className = "" }: HeadingProps) {
  return (
    <h3 className={`text-lg md:text-xl font-medium text-wa-primary mb-3 ${className}`}>
      {children}
    </h3>
  );
}

/**
 * Card/Block heading - for smaller component headings
 * Usage: Quick Facts, Skills Block, Market Insights
 */
export function BlockHeading({ children, className = "" }: HeadingProps) {
  return (
    <h2 className={`text-base font-semibold tracking-tight text-wa-primary mb-4 ${className}`}>
      {children}
    </h2>
  );
}
