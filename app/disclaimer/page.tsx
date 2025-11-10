import type { Metadata } from "next";
import { buildCanonical } from "@/lib/seo";

export const metadata: Metadata = {
  title: "Disclaimer – WorkAnywhere.pro",
  description: "Important information and limitations of liability for using WorkAnywhere.pro.",
  alternates: {
    canonical: buildCanonical("/disclaimer"),
  },
};

export default function DisclaimerPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12">
      <h1 className="mb-6 text-3xl font-semibold">Disclaimer</h1>

      <div className="space-y-6">
        <section>
          <h2 className="mb-3 mt-8 text-xl font-semibold">General Information</h2>
          <p className="mb-3 text-sm leading-relaxed text-muted-foreground">
            WorkAnywhere.pro provides job listings and company information for informational
            purposes only. We aggregate job postings from various third-party sources and may
            display jobs posted directly by companies. Our goal is to help you discover remote work
            opportunities, but we do not guarantee the accuracy, completeness, or suitability of any
            job listing or company information displayed on our site.
          </p>
        </section>

        <section>
          <h2 className="mb-3 mt-8 text-xl font-semibold">No Guarantees</h2>
          <p className="mb-3 text-sm leading-relaxed text-muted-foreground">
            We make no guarantees regarding:
          </p>
          <ul className="mb-3 ml-6 list-disc space-y-2 text-sm leading-relaxed text-muted-foreground">
            <li>
              Whether any job listing is still open, available, or has not been filled
            </li>
            <li>
              The accuracy of job descriptions, requirements, salary information, or company details
            </li>
            <li>
              Whether a particular job is suitable for your skills, experience, or career goals
            </li>
            <li>
              The legitimacy, quality, or reputation of employers or companies posting jobs
            </li>
            <li>
              The outcome of any job application or interaction with third-party employers
            </li>
          </ul>
          <p className="mb-3 text-sm leading-relaxed text-muted-foreground">
            Job listings may change, expire, or be removed without notice. It is your responsibility
            to verify all information directly with the employer or third-party job board before
            applying or making any decisions.
          </p>
        </section>

        <section>
          <h2 className="mb-3 mt-8 text-xl font-semibold">No Professional or Legal Advice</h2>
          <p className="mb-3 text-sm leading-relaxed text-muted-foreground">
            WorkAnywhere.pro does not provide legal, financial, tax, career, or professional advice.
            The information on our site is not intended to be a substitute for professional
            guidance. If you need advice regarding employment, contracts, taxes, immigration, or
            other matters related to remote work, please consult with qualified professionals.
          </p>
          <p className="mb-3 text-sm leading-relaxed text-muted-foreground">
            We are not responsible for any decisions you make based on information found on our
            site, including decisions about applying to jobs, relocating, or changing employment
            status.
          </p>
        </section>

        <section>
          <h2 className="mb-3 mt-8 text-xl font-semibold">Third-Party Content</h2>
          <p className="mb-3 text-sm leading-relaxed text-muted-foreground">
            Much of the content on WorkAnywhere.pro, including job descriptions, company
            information, and job board listings, originates from third-party sources. We do not
            create, verify, or endorse this content. Third parties are solely responsible for:
          </p>
          <ul className="mb-3 ml-6 list-disc space-y-2 text-sm leading-relaxed text-muted-foreground">
            <li>The accuracy and completeness of their job postings and company information</li>
            <li>Compliance with applicable laws and regulations</li>
            <li>The hiring process, application procedures, and employment decisions</li>
            <li>Any interactions, communications, or transactions with job seekers</li>
          </ul>
          <p className="mb-3 text-sm leading-relaxed text-muted-foreground">
            We are not responsible for errors, omissions, or misleading information in third-party
            content, nor are we responsible for the actions or omissions of third parties.
          </p>
        </section>

        <section>
          <h2 className="mb-3 mt-8 text-xl font-semibold">Limitation of Liability</h2>
          <p className="mb-3 text-sm leading-relaxed text-muted-foreground">
            To the fullest extent permitted by law, WorkAnywhere.pro and its operators will not be
            liable for any loss or damage, including but not limited to:
          </p>
          <ul className="mb-3 ml-6 list-disc space-y-2 text-sm leading-relaxed text-muted-foreground">
            <li>Loss of income, employment opportunities, or career prospects</li>
            <li>Financial losses resulting from applying to jobs or interacting with employers</li>
            <li>Damages arising from inaccurate, outdated, or misleading job listings</li>
            <li>Issues related to third-party websites, services, or employers</li>
            <li>Technical errors, site downtime, or data loss</li>
            <li>Any indirect, incidental, or consequential damages</li>
          </ul>
          <p className="mb-3 text-sm leading-relaxed text-muted-foreground">
            Your use of WorkAnywhere.pro is at your own risk. We provide the site "as is" without
            warranties of any kind, express or implied.
          </p>
        </section>
      </div>

      <p className="mt-12 text-xs text-muted-foreground">Last updated: 10 November 2025</p>
    </div>
  );
}

