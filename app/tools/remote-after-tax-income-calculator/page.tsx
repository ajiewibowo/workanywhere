import type { Metadata } from "next";
import Link from "next/link";
import Script from "next/script";
import { ArrowRight, Globe2, Sparkles, Clock } from "lucide-react";
import { estimateAfterTaxIncome } from "@/lib/sandbox/programmatic/remote-tax-calculator";

export const metadata: Metadata = {
  title: "Remote After-Tax Income Calculator – WorkAnywhere.pro",
  description:
    "Estimate your net income from a remote job after taxes. Compare take-home pay across 25+ countries for employees and contractors.",
  openGraph: {
    title: "Remote After-Tax Income Calculator – WorkAnywhere.pro",
    description:
      "Estimate your net income from a remote job after taxes. Compare take-home pay across 25+ countries.",
    url: "https://www.workanywhere.pro/tools/remote-after-tax-income-calculator",
    type: "website",
  },
};

const COUNTRY_NAMES: Record<string, string> = {
  // North America
  US: "United States",
  CA: "Canada",
  MX: "Mexico",
  // Europe
  UK: "United Kingdom",
  DE: "Germany",
  NL: "Netherlands",
  FR: "France",
  ES: "Spain",
  IT: "Italy",
  PT: "Portugal",
  IE: "Ireland",
  SE: "Sweden",
  NO: "Norway",
  DK: "Denmark",
  FI: "Finland",
  CH: "Switzerland",
  PL: "Poland",
  // APAC
  SG: "Singapore",
  AU: "Australia",
  NZ: "New Zealand",
  JP: "Japan",
  KR: "South Korea",
  IN: "India",
  ID: "Indonesia",
  PH: "Philippines",
  // Fallback
  OTHER: "Other Countries",
};

const VALID_COUNTRIES = [
  "US", "CA", "MX",
  "UK", "DE", "NL", "FR", "ES", "IT", "PT", "IE", "SE", "NO", "DK", "FI", "CH", "PL",
  "SG", "AU", "NZ", "JP", "KR", "IN", "ID", "PH",
  "OTHER",
];

const NORTH_AMERICA = ["US", "CA", "MX"];
const EUROPE = ["UK", "DE", "NL", "FR", "ES", "IT", "PT", "IE", "SE", "NO", "DK", "FI", "CH", "PL"];
const APAC = ["SG", "AU", "NZ", "JP", "KR", "IN", "ID", "PH"];

type Country =
  | "US" | "CA" | "MX"
  | "UK" | "DE" | "NL" | "FR" | "ES" | "IT" | "PT" | "IE" | "SE" | "NO" | "DK" | "FI" | "CH" | "PL"
  | "SG" | "AU" | "NZ" | "JP" | "KR" | "IN" | "ID" | "PH"
  | "OTHER";

type EmploymentType = "employee" | "contractor";

interface PageProps {
  searchParams: Promise<{
    country?: string;
    salary?: string;
    type?: string;
  }>;
}

function getRegionCopy(country: string | null): string {
  if (!country) {
    return "When evaluating remote job offers, understanding your actual take-home pay is essential. Remote workers often have different tax obligations depending on whether they are classified as employees or independent contractors. This calculator provides a quick estimate to help you compare opportunities across different countries and employment arrangements.";
  }

  if (NORTH_AMERICA.includes(country)) {
    return "Remote workers in North America navigate complex tax systems with federal, state, and provincial layers. In the United States and Canada, tax obligations can vary significantly based on your state or province of residence. Cross-border remote work between these countries requires careful consideration of tax treaties and withholding requirements. Contractors typically handle their own estimated tax payments quarterly, while employees benefit from automatic payroll deductions.";
  }

  if (EUROPE.includes(country)) {
    return "European remote workers face substantial social contribution requirements alongside income taxes. Most European countries have comprehensive social security systems funded through payroll deductions, which provide healthcare, unemployment, and pension benefits. Employees generally see higher deductions but gain access to robust social protections. Contractors in Europe must often register for VAT and handle social contributions independently, which can significantly impact net income.";
  }

  if (APAC.includes(country)) {
    return "The Asia-Pacific region offers diverse tax environments for remote workers, from Singapore's competitive flat rates to Japan's progressive system. This region has seen rapid growth in remote contractor arrangements, particularly in technology and digital services. Tax residency rules vary significantly across APAC countries, and remote workers should understand local requirements for declaring foreign-sourced income. Many countries in this region offer favorable tax treatment for certain types of remote work.";
  }

  // OTHER / fallback
  return "Remote workers around the world face varying tax obligations based on their country of residence and employment classification. Whether you work as an employee or contractor significantly impacts your tax burden and administrative requirements. This calculator provides a general estimate using average global rates—consult a local tax professional for accurate calculations specific to your situation.";
}

export default async function RemoteAfterTaxIncomeCalculatorPage({
  searchParams,
}: PageProps) {
  const params = await searchParams;

  const country = (params.country as Country) || null;
  const grossSalary = params.salary ? parseFloat(params.salary) : null;
  const employmentType = (params.type as EmploymentType) || null;

  const hasValidInput =
    country &&
    VALID_COUNTRIES.includes(country) &&
    grossSalary &&
    grossSalary > 0 &&
    employmentType &&
    ["employee", "contractor"].includes(employmentType);

  const result = hasValidInput
    ? estimateAfterTaxIncome({
        country: country as Country,
        grossAnnualIncome: grossSalary,
        employmentType: employmentType as EmploymentType,
      })
    : null;

  const selectedCountryName = country ? COUNTRY_NAMES[country] || country : null;

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 md:py-16">
      <div className="space-y-3 mb-8">
        <h1 className="text-2xl font-semibold tracking-tight md:text-3xl">
          Remote After-Tax Income Calculator
        </h1>
        <p className="max-w-2xl text-sm text-muted-foreground md:text-base">
          Estimate your net income from a remote job after taxes. Enter your gross
          annual salary to see your approximate take-home pay.
        </p>
      </div>

      <form
        method="GET"
        className="space-y-6 rounded-2xl border border-border bg-card/60 p-6 md:p-8"
      >
        <div className="grid gap-4 md:grid-cols-3">
          <div className="space-y-2">
            <label
              htmlFor="country"
              className="text-sm font-medium text-foreground"
            >
              Country
            </label>
            <select
              id="country"
              name="country"
              defaultValue={country || ""}
              className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
              required
            >
              <option value="" disabled>
                Select country
              </option>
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
                <option value="OTHER">Other countries</option>
              </optgroup>
            </select>
          </div>

          <div className="space-y-2">
            <label
              htmlFor="salary"
              className="text-sm font-medium text-foreground"
            >
              Gross Annual Salary (USD)
            </label>
            <input
              id="salary"
              name="salary"
              type="number"
              min="1"
              step="1"
              defaultValue={grossSalary || ""}
              placeholder="e.g. 80000"
              className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
              required
            />
          </div>

          <div className="space-y-2">
            <label htmlFor="type" className="text-sm font-medium text-foreground">
              Employment Type
            </label>
            <select
              id="type"
              name="type"
              defaultValue={employmentType || ""}
              className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
              required
            >
              <option value="" disabled>
                Select type
              </option>
              <option value="employee">Employee (W-2 / PAYE)</option>
              <option value="contractor">Contractor / Freelancer</option>
            </select>
          </div>
        </div>

        <button
          type="submit"
          className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground shadow-sm transition-colors hover:opacity-90"
        >
          Calculate After-Tax Income
        </button>
      </form>

      {result && (
        <div className="mt-8 rounded-2xl border border-emerald-500/30 bg-gradient-to-r from-emerald-500/15 via-emerald-400/10 to-teal-500/20 p-6 md:p-8">
          <h2 className="text-lg font-semibold tracking-tight md:text-xl mb-4">
            Your Estimated Take-Home Pay
          </h2>
          <div className="grid gap-4 md:grid-cols-3">
            <div className="space-y-1">
              <p className="text-sm text-muted-foreground">Net Annual Income</p>
              <p className="text-2xl font-semibold text-foreground">
                ${result.netAnnualIncome.toLocaleString("en-US", {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                })}
              </p>
            </div>
            <div className="space-y-1">
              <p className="text-sm text-muted-foreground">Net Monthly Income</p>
              <p className="text-2xl font-semibold text-foreground">
                ${result.netMonthlyIncome.toLocaleString("en-US", {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                })}
              </p>
            </div>
            <div className="space-y-1">
              <p className="text-sm text-muted-foreground">Estimated Tax Rate</p>
              <p className="text-2xl font-semibold text-foreground">
                {(result.estimatedTaxRate * 100).toFixed(0)}%
              </p>
            </div>
          </div>
          <p className="mt-4 text-xs text-muted-foreground">
            This is an estimate for comparison purposes only. Actual taxes vary
            based on deductions, credits, and local regulations.
          </p>
        </div>
      )}

      {/* SEO Section 1: Country-specific with contextual copy */}
      <section className="mt-12 space-y-4">
        <h2 className="text-lg font-semibold tracking-tight md:text-xl">
          After-Tax Income for Remote Jobs
          {selectedCountryName ? ` in ${selectedCountryName}` : ""}
        </h2>
        <p className="text-sm text-muted-foreground md:text-base">
          {getRegionCopy(country)}
        </p>
      </section>

      {/* CTA Section */}
      <section className="mt-8 rounded-2xl border border-emerald-500/30 bg-gradient-to-r from-emerald-500/15 via-emerald-400/10 to-teal-500/20 p-6 text-center md:p-8">
        <h3 className="text-lg font-semibold tracking-tight md:text-2xl">
          Turn your take-home pay into a better remote job
        </h3>
        <p className="mt-3 text-sm text-muted-foreground md:text-base">
          Now that you know your estimated after-tax income, the next step is finding remote roles that actually pay what you&apos;re worth — across companies, countries, and time zones.
        </p>

        <div className="mt-5 flex justify-center">
          <Link
            href="/"
            className="cursor-pointer inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground shadow-sm transition-colors hover:opacity-90"
          >
            Browse remote jobs
            <ArrowRight className="ml-2 h-4 w-4" />
          </Link>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-center gap-4 text-xs font-medium text-foreground/80">
          <div className="inline-flex items-center gap-1">
            <Globe2 className="h-3.5 w-3.5" />
            <span>Global-friendly roles</span>
          </div>
          <div className="inline-flex items-center gap-1">
            <Sparkles className="h-3.5 w-3.5" />
            <span>Curated, not scraped</span>
          </div>
          <div className="inline-flex items-center gap-1">
            <Clock className="h-3.5 w-3.5" />
            <span>New jobs every week</span>
          </div>
        </div>
      </section>

      {/* SEO Section 2: Comparison context */}
      <section className="mt-8 space-y-4">
        <h2 className="text-lg font-semibold tracking-tight md:text-xl">
          Compare Remote Job Offers After Tax
        </h2>
        <p className="text-sm text-muted-foreground md:text-base">
          A higher gross salary does not always mean more money in your pocket.
          Tax rates vary significantly between countries and employment types.
          Contractors typically face higher tax rates due to self-employment
          taxes, but may also have more deduction opportunities. Use this
          calculator to compare two remote job offers side by side and make an
          informed decision based on your estimated net income.
        </p>
      </section>

      {/* FAQ Section */}
      <section className="mt-12 space-y-6">
        <h2 className="text-lg font-semibold tracking-tight md:text-xl">
          After-Tax Income Calculator – Frequently Asked Questions
        </h2>

        <div className="space-y-5">
          <div>
            <h3 className="text-sm font-medium text-foreground">
              How do I calculate my after-tax income from a remote job?
            </h3>
            <p className="mt-1 text-sm text-muted-foreground">
              Enter your gross annual salary, select your country of tax residence, and choose your employment type (employee or contractor). The calculator estimates your net income by applying typical tax rates for your location and work arrangement.
            </p>
          </div>

          <div>
            <h3 className="text-sm font-medium text-foreground">
              Why is after-tax income different for employees and contractors?
            </h3>
            <p className="mt-1 text-sm text-muted-foreground">
              Employees typically have taxes withheld by their employer, including social security contributions. Contractors pay self-employment taxes and are responsible for their own contributions, which often results in a higher overall tax burden but may allow for more deductions.
            </p>
          </div>

          <div>
            <h3 className="text-sm font-medium text-foreground">
              Are these after-tax estimates accurate for my situation?
            </h3>
            <p className="mt-1 text-sm text-muted-foreground">
              This calculator uses simplified flat tax rates for estimation purposes. Your actual tax liability depends on deductions, credits, filing status, and local regulations. Always consult a qualified tax professional for accurate calculations.
            </p>
          </div>

          <div>
            <h3 className="text-sm font-medium text-foreground">
              Can I use this calculator to compare remote job offers?
            </h3>
            <p className="mt-1 text-sm text-muted-foreground">
              Yes. Run the calculator multiple times with different salary and country combinations to compare estimated take-home pay across offers. This helps you evaluate opportunities based on net income rather than headline salary figures.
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

      {/* Disclaimer */}
      <p className="mt-8 text-xs text-muted-foreground text-center">
        This tool provides simplified estimates using flat tax rates for
        educational and comparison purposes only. It is not tax advice. Consult a
        qualified tax professional for accurate calculations.
      </p>

      {/* FAQ Schema for SEO */}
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
                "name": "How do I calculate my after-tax income from a remote job?",
                "acceptedAnswer": {
                  "@type": "Answer",
                  "text": "Enter your gross annual salary, select your country of tax residence, and choose your employment type (employee or contractor). The calculator estimates your net income by applying typical tax rates for your location and work arrangement."
                }
              },
              {
                "@type": "Question",
                "name": "Why is after-tax income different for employees and contractors?",
                "acceptedAnswer": {
                  "@type": "Answer",
                  "text": "Employees typically have taxes withheld by their employer, including social security contributions. Contractors pay self-employment taxes and are responsible for their own contributions, which often results in a higher overall tax burden but may allow for more deductions."
                }
              },
              {
                "@type": "Question",
                "name": "Are these after-tax estimates accurate for my situation?",
                "acceptedAnswer": {
                  "@type": "Answer",
                  "text": "This calculator uses simplified flat tax rates for estimation purposes. Your actual tax liability depends on deductions, credits, filing status, and local regulations. Always consult a qualified tax professional for accurate calculations."
                }
              },
              {
                "@type": "Question",
                "name": "Can I use this calculator to compare remote job offers?",
                "acceptedAnswer": {
                  "@type": "Answer",
                  "text": "Yes. Run the calculator multiple times with different salary and country combinations to compare estimated take-home pay across offers. This helps you evaluate opportunities based on net income rather than headline salary figures."
                }
              }
            ]
          })
        }}
      />
    </div>
  );
}
