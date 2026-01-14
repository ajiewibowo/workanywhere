import type { Metadata } from "next";
import Script from "next/script";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { compareJobOffers, type JobOffer, type ComparedOffer } from "@/lib/sandbox/programmatic/offer-comparison";

export const metadata: Metadata = {
  title: "Remote Job Offer Comparison Tool – WorkAnywhere.pro",
  description:
    "Compare 2–3 remote job offers side by side. See net income, tax rates, and ranking to pick the best offer for your take-home pay.",
  openGraph: {
    title: "Remote Job Offer Comparison Tool – WorkAnywhere.pro",
    description:
      "Compare remote job offers by after-tax income. See which offer pays the most after taxes.",
    url: "https://www.workanywhere.pro/tools/remote-job-offer-comparison",
    type: "website",
  },
};

const COUNTRY_NAMES: Record<string, string> = {
  US: "United States", CA: "Canada", MX: "Mexico",
  UK: "United Kingdom", DE: "Germany", NL: "Netherlands", FR: "France",
  ES: "Spain", IT: "Italy", PT: "Portugal", IE: "Ireland", SE: "Sweden",
  NO: "Norway", DK: "Denmark", FI: "Finland", CH: "Switzerland", PL: "Poland",
  SG: "Singapore", AU: "Australia", NZ: "New Zealand", JP: "Japan",
  KR: "South Korea", IN: "India", ID: "Indonesia", PH: "Philippines",
  OTHER: "Other",
};

const VALID_COUNTRIES = [
  "US", "CA", "MX",
  "UK", "DE", "NL", "FR", "ES", "IT", "PT", "IE", "SE", "NO", "DK", "FI", "CH", "PL",
  "SG", "AU", "NZ", "JP", "KR", "IN", "ID", "PH",
  "OTHER",
];

type Country =
  | "US" | "CA" | "MX"
  | "UK" | "DE" | "NL" | "FR" | "ES" | "IT" | "PT" | "IE" | "SE" | "NO" | "DK" | "FI" | "CH" | "PL"
  | "SG" | "AU" | "NZ" | "JP" | "KR" | "IN" | "ID" | "PH"
  | "OTHER";

type EmploymentType = "employee" | "contractor";

interface PageProps {
  searchParams: Promise<{
    c1?: string; s1?: string; t1?: string;
    c2?: string; s2?: string; t2?: string;
    c3?: string; s3?: string; t3?: string;
  }>;
}

function parseOffer(
  country: string | undefined,
  salary: string | undefined,
  type: string | undefined
): JobOffer | null {
  if (!country || !salary || !type) return null;
  if (!VALID_COUNTRIES.includes(country)) return null;
  const salaryNum = parseFloat(salary);
  if (isNaN(salaryNum) || salaryNum <= 0) return null;
  if (type !== "employee" && type !== "contractor") return null;

  return {
    country: country as Country,
    grossAnnualSalary: salaryNum,
    employmentType: type as EmploymentType,
  };
}

function getRankLabel(rank: number): string {
  if (rank === 1) return "Best";
  if (rank === 2) return "2nd";
  return "3rd";
}

function getRankColor(rank: number): string {
  if (rank === 1) return "text-emerald-500";
  if (rank === 2) return "text-yellow-500";
  return "text-muted-foreground";
}

function OfferInputFields({ index }: { index: number }) {
  return (
    <div className="space-y-3 rounded-xl border border-border bg-card/40 p-4">
      <p className="text-sm font-medium text-foreground">Offer {index}</p>
      <div className="space-y-2">
        <label htmlFor={`c${index}`} className="text-xs text-muted-foreground">
          Country
        </label>
        <select
          id={`c${index}`}
          name={`c${index}`}
          className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
          required={index <= 2}
        >
          <option value="">Select</option>
          <optgroup label="North America">
            <option value="US">United States</option>
            <option value="CA">Canada</option>
            <option value="MX">Mexico</option>
          </optgroup>
          <optgroup label="Europe">
            <option value="UK">United Kingdom</option>
            <option value="DE">Germany</option>
            <option value="NL">Netherlands</option>
            <option value="FR">France</option>
            <option value="ES">Spain</option>
            <option value="IT">Italy</option>
            <option value="PT">Portugal</option>
            <option value="IE">Ireland</option>
            <option value="SE">Sweden</option>
            <option value="NO">Norway</option>
            <option value="DK">Denmark</option>
            <option value="FI">Finland</option>
            <option value="CH">Switzerland</option>
            <option value="PL">Poland</option>
          </optgroup>
          <optgroup label="Asia-Pacific">
            <option value="SG">Singapore</option>
            <option value="AU">Australia</option>
            <option value="NZ">New Zealand</option>
            <option value="JP">Japan</option>
            <option value="KR">South Korea</option>
            <option value="IN">India</option>
            <option value="ID">Indonesia</option>
            <option value="PH">Philippines</option>
          </optgroup>
          <optgroup label="Other">
            <option value="OTHER">Other</option>
          </optgroup>
        </select>
      </div>
      <div className="space-y-2">
        <label htmlFor={`t${index}`} className="text-xs text-muted-foreground">
          Employment Type
        </label>
        <select
          id={`t${index}`}
          name={`t${index}`}
          className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
          required={index <= 2}
        >
          <option value="">Select</option>
          <option value="employee">Employee</option>
          <option value="contractor">Contractor</option>
        </select>
      </div>
      <div className="space-y-2">
        <label htmlFor={`s${index}`} className="text-xs text-muted-foreground">
          Gross Annual Salary (USD)
        </label>
        <input
          id={`s${index}`}
          name={`s${index}`}
          type="number"
          min="1"
          step="1"
          placeholder="e.g. 80000"
          className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
          required={index <= 2}
        />
      </div>
    </div>
  );
}

function ResultCard({ offer, index }: { offer: ComparedOffer; index: number }) {
  return (
    <div className="space-y-3 rounded-xl border border-border bg-card/60 p-4">
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium text-foreground">Offer {index}</p>
        <span className={`text-sm font-semibold ${getRankColor(offer.rankIndex)}`}>
          {getRankLabel(offer.rankIndex)}
        </span>
      </div>
      <div className="space-y-1 text-sm">
        <p className="text-muted-foreground">
          {COUNTRY_NAMES[offer.country]} · {offer.employmentType === "employee" ? "Employee" : "Contractor"}
        </p>
        <p className="text-muted-foreground">
          Gross: ${offer.grossAnnualSalary.toLocaleString("en-US")}
        </p>
      </div>
      <div className="border-t border-border pt-3 space-y-2">
        <div>
          <p className="text-xs text-muted-foreground">Net Annual</p>
          <p className="text-lg font-semibold text-foreground">
            ${offer.netAnnualIncome.toLocaleString("en-US", { minimumFractionDigits: 2 })}
          </p>
        </div>
        <div>
          <p className="text-xs text-muted-foreground">Net Monthly</p>
          <p className="text-base font-medium text-foreground">
            ${offer.netMonthlyIncome.toLocaleString("en-US", { minimumFractionDigits: 2 })}
          </p>
        </div>
        <div>
          <p className="text-xs text-muted-foreground">Est. Tax Rate</p>
          <p className="text-base font-medium text-foreground">
            {(offer.estimatedTaxRate * 100).toFixed(0)}%
          </p>
        </div>
      </div>
    </div>
  );
}

export default async function RemoteJobOfferComparisonPage({ searchParams }: PageProps) {
  const params = await searchParams;

  const offer1 = parseOffer(params.c1, params.s1, params.t1);
  const offer2 = parseOffer(params.c2, params.s2, params.t2);
  const offer3 = parseOffer(params.c3, params.s3, params.t3);

  const offers: JobOffer[] = [offer1, offer2, offer3].filter((o): o is JobOffer => o !== null);
  const results: ComparedOffer[] = offers.length >= 2 ? compareJobOffers(offers) : [];

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 md:py-16">
      <div className="space-y-3 mb-8">
        <h1 className="text-2xl font-semibold tracking-tight md:text-3xl">
          Remote Job Offer Comparison Tool
        </h1>
        <p className="max-w-2xl text-sm text-muted-foreground md:text-base">
          Compare 2–3 remote job offers side by side. See which one gives you the highest take-home pay after taxes.
        </p>
      </div>

      <form method="GET" className="space-y-6 rounded-2xl border border-border bg-card/60 p-6 md:p-8">
        <div className="grid gap-4 md:grid-cols-3">
          <OfferInputFields index={1} />
          <OfferInputFields index={2} />
          <OfferInputFields index={3} />
        </div>
        <p className="text-xs text-muted-foreground">
          Offer 3 is optional. Fill in at least 2 offers to compare.
        </p>
        <button
          type="submit"
          className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground shadow-sm transition-colors hover:opacity-90"
        >
          Compare Offers
        </button>
      </form>

      {results.length >= 2 && (
        <div className="mt-8 space-y-6">
          <h2 className="text-lg font-semibold tracking-tight md:text-xl">
            Comparison Results
          </h2>
          <div className="grid gap-4 md:grid-cols-3">
            {results.map((offer, i) => (
              <ResultCard key={i} offer={offer} index={i + 1} />
            ))}
          </div>

          <p className="text-xs text-muted-foreground text-center">
            Estimates only. Not tax advice. Consult a qualified tax professional for accurate calculations.
          </p>

          <div className="rounded-2xl border border-emerald-500/30 bg-gradient-to-r from-emerald-500/15 via-emerald-400/10 to-teal-500/20 p-6 text-center">
            <h3 className="text-lg font-semibold tracking-tight">
              Ready to find more remote opportunities?
            </h3>
            <p className="mt-2 text-sm text-muted-foreground">
              Explore curated remote jobs from companies hiring worldwide.
            </p>
            <div className="mt-4">
              <Link
                href="/"
                className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground shadow-sm transition-colors hover:opacity-90"
              >
                Browse remote jobs
                <ArrowRight className="ml-2 h-4 w-4" />
              </Link>
            </div>
          </div>
        </div>
      )}

      <section className="mt-12 space-y-4">
        <h2 className="text-lg font-semibold tracking-tight md:text-xl">
          Why Compare Remote Job Offers?
        </h2>
        <p className="text-sm text-muted-foreground md:text-base">
          A higher gross salary does not always mean more money in your pocket. Tax rates vary significantly between countries and employment types. Contractors typically face higher tax rates due to self-employment taxes, while employees may have access to benefits that offset lower net pay. This tool helps you make informed decisions based on estimated take-home pay rather than headline numbers.
        </p>
      </section>

      <section className="mt-12 space-y-6">
        <h2 className="text-lg font-semibold tracking-tight md:text-xl">
          Remote Job Offer Comparison – Frequently Asked Questions
        </h2>

        <div className="space-y-5">
          <div>
            <h3 className="text-sm font-medium text-foreground">
              How do I compare remote job offers fairly?
            </h3>
            <p className="mt-1 text-sm text-muted-foreground">
              Focus on after-tax income rather than gross salary. Consider the country where you will be taxed, your employment type (employee vs contractor), and any additional benefits or deductions that apply to each offer.
            </p>
          </div>

          <div>
            <h3 className="text-sm font-medium text-foreground">
              Why does after-tax income matter more than salary?
            </h3>
            <p className="mt-1 text-sm text-muted-foreground">
              Your gross salary is what you earn on paper, but after-tax income is what you actually take home. Two offers with the same salary can result in vastly different net pay depending on tax rates and employment structure.
            </p>
          </div>

          <div>
            <h3 className="text-sm font-medium text-foreground">
              Is a contractor remote job always worse after tax?
            </h3>
            <p className="mt-1 text-sm text-muted-foreground">
              Not necessarily. Contractors often pay higher self-employment taxes, but they may also deduct business expenses. The best option depends on your specific country, tax bracket, and available deductions.
            </p>
          </div>

          <div>
            <h3 className="text-sm font-medium text-foreground">
              How do I compare remote job offers across countries?
            </h3>
            <p className="mt-1 text-sm text-muted-foreground">
              Use a standardized currency (like USD) and compare estimated net income after local taxes. Each country has different tax rates and rules for employees and contractors, so direct salary comparison can be misleading.
            </p>
          </div>

          <div>
            <h3 className="text-sm font-medium text-foreground">
              What is the best remote job offer after tax?
            </h3>
            <p className="mt-1 text-sm text-muted-foreground">
              The best offer is the one that gives you the highest after-tax income while meeting your lifestyle and career goals. Use this tool to estimate net pay, but consult a tax professional for personalized advice.
            </p>
          </div>
        </div>

        <div className="pt-4">
          <Link
            href="/"
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground shadow-sm transition-colors hover:opacity-90"
          >
            Browse remote jobs worldwide
            <ArrowRight className="ml-2 h-4 w-4" />
          </Link>
        </div>
      </section>

      <p className="mt-8 text-xs text-muted-foreground text-center">
        This tool provides simplified estimates using flat tax rates for educational and comparison purposes only. It is not tax advice.
      </p>

      <Script
        id="faq-schema"
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "FAQPage",
            "mainEntity": [
              {
                "@type": "Question",
                "name": "How do I compare remote job offers fairly?",
                "acceptedAnswer": {
                  "@type": "Answer",
                  "text": "Focus on after-tax income rather than gross salary. Consider the country where you will be taxed, your employment type (employee vs contractor), and any additional benefits or deductions that apply to each offer."
                }
              },
              {
                "@type": "Question",
                "name": "Why does after-tax income matter more than salary?",
                "acceptedAnswer": {
                  "@type": "Answer",
                  "text": "Your gross salary is what you earn on paper, but after-tax income is what you actually take home. Two offers with the same salary can result in vastly different net pay depending on tax rates and employment structure."
                }
              },
              {
                "@type": "Question",
                "name": "Is a contractor remote job always worse after tax?",
                "acceptedAnswer": {
                  "@type": "Answer",
                  "text": "Not necessarily. Contractors often pay higher self-employment taxes, but they may also deduct business expenses. The best option depends on your specific country, tax bracket, and available deductions."
                }
              },
              {
                "@type": "Question",
                "name": "How do I compare remote job offers across countries?",
                "acceptedAnswer": {
                  "@type": "Answer",
                  "text": "Use a standardized currency (like USD) and compare estimated net income after local taxes. Each country has different tax rates and rules for employees and contractors, so direct salary comparison can be misleading."
                }
              },
              {
                "@type": "Question",
                "name": "What is the best remote job offer after tax?",
                "acceptedAnswer": {
                  "@type": "Answer",
                  "text": "The best offer is the one that gives you the highest after-tax income while meeting your lifestyle and career goals. Use this tool to estimate net pay, but consult a tax professional for personalized advice."
                }
              }
            ]
          })
        }}
      />
    </div>
  );
}
