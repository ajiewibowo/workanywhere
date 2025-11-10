import type { Metadata } from "next";
import { NewsletterDialog } from "../components/newsletter/newsletter-dialog";
import { buildCanonical } from "@/lib/seo";

export const metadata: Metadata = {
  alternates: {
    canonical: buildCanonical("/newsletter"),
  },
};

export default function NewsletterPage() {
  return <NewsletterDialog />;
}

