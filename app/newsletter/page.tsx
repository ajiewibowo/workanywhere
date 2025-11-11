import type { Metadata } from "next";
import { NewsletterDialog } from "../components/newsletter/newsletter-dialog";
import { buildCanonical } from "@/lib/seo";

export const metadata: Metadata = {
  alternates: {
    canonical: buildCanonical("/newsletter"),
  },
};

export default function NewsletterPage() {
  return (
    <>
      <h1 className="sr-only">WorkAnywhere Newsletter</h1>
      <NewsletterDialog />
    </>
  );
}

