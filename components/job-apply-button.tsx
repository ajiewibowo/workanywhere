"use client";

type ApplyButtonProps = {
  jobSlug: string;
  className?: string;
  children?: React.ReactNode;
};

export function ApplyButton({ jobSlug, className, children }: ApplyButtonProps) {
  const handleClick = () => {
    // GA4 event (if gtag is available)
    if (typeof window !== "undefined" && (window as any).gtag) {
      (window as any).gtag("event", "job_apply_click", {
        event_category: "Job",
        event_label: jobSlug,
      });
    }

    // We don't prevent default; the <a> will still navigate to /out/[slug]
  };

  return (
    <a
      href={`/out/${jobSlug}`}
      target="_blank"
      rel="noopener noreferrer"
      onClick={handleClick}
      className={className}
    >
      {children || "Apply"}
    </a>
  );
}

