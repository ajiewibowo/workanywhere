import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Remote Work Guides | WorkAnywhere.pro",
  description:
    "Comprehensive guides on finding remote jobs, building remote careers, and thriving in remote work environments.",
};

export default function GuidesLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}

