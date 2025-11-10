import type { Metadata } from "next";
import { buildCanonical } from "@/lib/seo";

export const metadata: Metadata = {
  title: "Terms of Use – WorkAnywhere.pro",
  description: "Read the terms of use for WorkAnywhere.pro, a remote job aggregator and job board.",
  alternates: {
    canonical: buildCanonical("/terms"),
  },
};

export default function TermsPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12">
      <h1 className="mb-6 text-3xl font-semibold">Terms of Use</h1>

      <div className="space-y-6">
        <section>
          <h2 className="mb-3 mt-8 text-xl font-semibold">Acceptance of Terms</h2>
          <p className="mb-3 text-sm leading-relaxed text-muted-foreground">
            By accessing or using WorkAnywhere.pro, you agree to be bound by these Terms of Use.
            If you do not agree to these terms, please do not use our website. We may update these
            terms from time to time, and your continued use of the site after changes are posted
            constitutes acceptance of the updated terms.
          </p>
        </section>

        <section>
          <h2 className="mb-3 mt-8 text-xl font-semibold">What WorkAnywhere.pro Does</h2>
          <p className="mb-3 text-sm leading-relaxed text-muted-foreground">
            WorkAnywhere.pro is a remote job aggregator and job board. We collect and display job
            listings from various third-party sources, including but not limited to Remotive,
            RemoteOK, WeWorkRemotely, and company ATS systems. We may also allow companies to post
            jobs directly on our platform. Our goal is to help you discover remote work
            opportunities in one convenient place.
          </p>
        </section>

        <section>
          <h2 className="mb-3 mt-8 text-xl font-semibold">No Employment Relationship</h2>
          <p className="mb-3 text-sm leading-relaxed text-muted-foreground">
            WorkAnywhere.pro is not an employer, recruiter, or hiring agency. We do not employ
            anyone, and we are not involved in the hiring process. All job listings are provided for
            informational purposes only. When you click on a job listing, you will be redirected to
            a third-party website where the actual employer or their representative handles all
            aspects of the application and hiring process.
          </p>
          <p className="mb-3 text-sm leading-relaxed text-muted-foreground">
            We are not responsible for any employment decisions, job offers, or interactions
            between you and third-party employers or job boards.
          </p>
        </section>

        <section>
          <h2 className="mb-3 mt-8 text-xl font-semibold">Accuracy and Availability</h2>
          <p className="mb-3 text-sm leading-relaxed text-muted-foreground">
            While we strive to provide accurate and up-to-date job listings, we cannot guarantee
            that:
          </p>
          <ul className="mb-3 ml-6 list-disc space-y-2 text-sm leading-relaxed text-muted-foreground">
            <li>All job listings are current, accurate, or still available</li>
            <li>Job descriptions match the actual requirements or conditions</li>
            <li>Third-party websites linked from our site are accessible or functional</li>
            <li>Our website will be available without interruption or errors</li>
          </ul>
          <p className="mb-3 text-sm leading-relaxed text-muted-foreground">
            Job listings may expire, be filled, or change without notice. The site is provided "as
            is" without warranties of any kind, either express or implied.
          </p>
        </section>

        <section>
          <h2 className="mb-3 mt-8 text-xl font-semibold">Acceptable Use</h2>
          <p className="mb-3 text-sm leading-relaxed text-muted-foreground">
            You agree to use WorkAnywhere.pro in a lawful and respectful manner. You may not:
          </p>
          <ul className="mb-3 ml-6 list-disc space-y-2 text-sm leading-relaxed text-muted-foreground">
            <li>Scrape, crawl, or extract data from our site at scale without permission</li>
            <li>Use automated tools or bots to access the site in ways that could harm performance</li>
            <li>Attempt to breach security, interfere with site operations, or introduce malware</li>
            <li>Post spam, false information, or malicious content</li>
            <li>Impersonate others or misrepresent your identity</li>
          </ul>
          <p className="mb-3 text-sm leading-relaxed text-muted-foreground">
            We reserve the right to restrict or terminate access to anyone who violates these
            terms.
          </p>
        </section>

        <section>
          <h2 className="mb-3 mt-8 text-xl font-semibold">Links to Third-Party Sites</h2>
          <p className="mb-3 text-sm leading-relaxed text-muted-foreground">
            Our website contains links to third-party websites, including employer sites, job
            boards, and other external resources. We are not responsible for:
          </p>
          <ul className="mb-3 ml-6 list-disc space-y-2 text-sm leading-relaxed text-muted-foreground">
            <li>The content, accuracy, or availability of third-party sites</li>
            <li>The privacy practices or policies of third-party sites</li>
            <li>Any transactions, interactions, or agreements between you and third parties</li>
            <li>Any loss or damage resulting from your use of third-party sites</li>
          </ul>
          <p className="mb-3 text-sm leading-relaxed text-muted-foreground">
            When you leave our site, you are subject to the terms and policies of the third-party
            site you visit. We encourage you to review those terms and policies before proceeding.
          </p>
        </section>

        <section>
          <h2 className="mb-3 mt-8 text-xl font-semibold">Changes to the Site and to These Terms</h2>
          <p className="mb-3 text-sm leading-relaxed text-muted-foreground">
            We may modify, suspend, or discontinue any aspect of WorkAnywhere.pro at any time,
            including features, content, or availability. We may also update these Terms of Use from
            time to time. The "Last updated" date at the bottom of this page indicates when these
            terms were last revised. Your continued use of the site after changes are posted
            constitutes acceptance of the updated terms.
          </p>
        </section>

        <section>
          <h2 className="mb-3 mt-8 text-xl font-semibold">Governing Law</h2>
          <p className="mb-3 text-sm leading-relaxed text-muted-foreground">
            These Terms of Use are governed by the laws applicable in the jurisdiction where
            WorkAnywhere.pro operates. Any disputes arising from or relating to these terms or your
            use of the site will be resolved in accordance with applicable law.
          </p>
        </section>
      </div>

      <p className="mt-12 text-xs text-muted-foreground">Last updated: 10 November 2025</p>
    </div>
  );
}

