import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";

export const metadata: Metadata = {
  title: "Remote Salary to Hourly Calculator – WorkAnywhere.pro",
  description:
    "Convert your annual salary to hourly rate. Calculate your equivalent hourly pay as a remote worker with this simple tool.",
  openGraph: {
    title: "Remote Salary to Hourly Calculator – WorkAnywhere.pro",
    description:
      "Convert your annual salary to hourly rate. Calculate your equivalent hourly pay as a remote worker.",
    url: "https://www.workanywhere.pro/tools/remote-salary-to-hourly-calculator",
    type: "website",
  },
};

interface PageProps {
  searchParams: Promise<{
    salary?: string;
    hours?: string;
    weeks?: string;
  }>;
}

export default async function RemoteSalaryToHourlyCalculatorPage({
  searchParams,
}: PageProps) {
  const params = await searchParams;

  const annualSalary = params.salary ? parseFloat(params.salary) : null;
  const hoursPerWeek = params.hours ? parseFloat(params.hours) : 40;
  const weeksPerYear = params.weeks ? parseFloat(params.weeks) : 52;

  const hasValidInput =
    annualSalary !== null &&
    annualSalary > 0 &&
    hoursPerWeek > 0 &&
    weeksPerYear > 0;

  const totalHoursPerYear = hoursPerWeek * weeksPerYear;
  const hourlyRate = hasValidInput ? annualSalary / totalHoursPerYear : null;
  const monthlyRate = annualSalary ? annualSalary / 12 : null;

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 md:py-16">
      <div className="space-y-3 mb-8">
        <h1 className="text-2xl font-semibold tracking-tight md:text-3xl">
          Remote Salary to Hourly Calculator
        </h1>
        <p className="max-w-2xl text-sm text-muted-foreground md:text-base">
          Convert your annual salary into an equivalent hourly rate. Enter your
          salary and working hours to see what you earn per hour as a remote
          worker.
        </p>
      </div>

      <form
        method="GET"
        className="space-y-6 rounded-2xl border border-border bg-card/60 p-6 md:p-8"
      >
        <div className="grid gap-4 md:grid-cols-3">
          <div className="space-y-2">
            <label
              htmlFor="salary"
              className="text-sm font-medium text-foreground"
            >
              Annual Salary (USD)
            </label>
            <input
              id="salary"
              name="salary"
              type="number"
              min="1"
              step="1"
              defaultValue={annualSalary || ""}
              placeholder="e.g. 75000"
              className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
              required
            />
          </div>

          <div className="space-y-2">
            <label
              htmlFor="hours"
              className="text-sm font-medium text-foreground"
            >
              Hours per Week
            </label>
            <input
              id="hours"
              name="hours"
              type="number"
              min="1"
              max="168"
              step="1"
              defaultValue={params.hours || 40}
              placeholder="40"
              className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
              required
            />
          </div>

          <div className="space-y-2">
            <label
              htmlFor="weeks"
              className="text-sm font-medium text-foreground"
            >
              Weeks per Year
            </label>
            <input
              id="weeks"
              name="weeks"
              type="number"
              min="1"
              max="52"
              step="1"
              defaultValue={params.weeks || 52}
              placeholder="52"
              className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
              required
            />
          </div>
        </div>

        <button
          type="submit"
          className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground shadow-sm transition-colors hover:opacity-90"
        >
          Calculate Hourly Rate
        </button>
      </form>

      {hourlyRate !== null && monthlyRate !== null && (
        <div className="mt-8 rounded-2xl border border-emerald-500/30 bg-gradient-to-r from-emerald-500/15 via-emerald-400/10 to-teal-500/20 p-6 md:p-8">
          <h2 className="text-lg font-semibold tracking-tight md:text-xl mb-4">
            Your Equivalent Hourly Rate
          </h2>
          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-1">
              <p className="text-sm text-muted-foreground">Hourly Rate</p>
              <p className="text-2xl font-semibold text-foreground">
                $
                {hourlyRate.toLocaleString("en-US", {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                })}
              </p>
            </div>
            <div className="space-y-1">
              <p className="text-sm text-muted-foreground">Monthly Salary</p>
              <p className="text-2xl font-semibold text-foreground">
                $
                {monthlyRate.toLocaleString("en-US", {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                })}
              </p>
            </div>
          </div>
          <p className="mt-4 text-xs text-muted-foreground">
            Based on $
            {annualSalary?.toLocaleString("en-US", {
              minimumFractionDigits: 0,
              maximumFractionDigits: 0,
            })}
            /year ÷ {hoursPerWeek} hours/week ÷ {weeksPerYear} weeks/year.
          </p>
        </div>
      )}

      {/* SEO Section */}
      <section className="mt-12 space-y-4">
        <h2 className="text-lg font-semibold tracking-tight md:text-xl">
          Why Convert Salary to Hourly Rate?
        </h2>
        <p className="text-sm text-muted-foreground md:text-base">
          Understanding your hourly rate helps you evaluate the true value of
          your time. When comparing job offers or freelance opportunities,
          knowing your equivalent hourly pay makes it easier to assess whether a
          new role offers better compensation.
        </p>
        <p className="text-sm text-muted-foreground md:text-base">
          Remote workers often have the flexibility to take on side projects or
          freelance work. Knowing your current hourly rate helps you set
          appropriate rates for additional work and avoid undervaluing your
          skills.
        </p>
        <p className="text-sm text-muted-foreground md:text-base">
          This calculator also helps you understand the impact of working fewer
          weeks per year due to unpaid leave or vacation. By adjusting the weeks
          per year, you can see how time off affects your effective hourly
          earnings.
        </p>
      </section>

      {/* FAQ Section */}
      <section className="mt-12 space-y-6">
        <h2 className="text-lg font-semibold tracking-tight md:text-xl">
          Salary to Hourly Calculator – Frequently Asked Questions
        </h2>
        <div className="space-y-4">
          <div className="space-y-2">
            <h3 className="text-sm font-medium text-foreground">
              How do I convert annual salary to hourly rate?
            </h3>
            <p className="text-sm text-muted-foreground">
              Divide your annual salary by the total hours worked per year
              (hours per week × weeks per year). This tool does the calculation
              automatically.
            </p>
          </div>
          <div className="space-y-2">
            <h3 className="text-sm font-medium text-foreground">
              What is the standard calculation for hourly rate?
            </h3>
            <p className="text-sm text-muted-foreground">
              The standard full-time calculation uses 40 hours per week and 52
              weeks per year, giving 2,080 working hours annually. Divide your
              salary by 2,080 to get your hourly rate.
            </p>
          </div>
          <div className="space-y-2">
            <h3 className="text-sm font-medium text-foreground">
              Why does my hourly rate increase when I reduce weeks per year?
            </h3>
            <p className="text-sm text-muted-foreground">
              When you work fewer weeks but earn the same salary, each hour of
              work is worth more. This reflects the true value of your time when
              accounting for paid vacation or holidays.
            </p>
          </div>
          <div className="space-y-2">
            <h3 className="text-sm font-medium text-foreground">
              Should I include overtime hours in the calculation?
            </h3>
            <p className="text-sm text-muted-foreground">
              For an accurate hourly rate, include only your regular contracted
              hours. If you regularly work overtime, your effective hourly rate
              is lower than the calculated amount.
            </p>
          </div>
        </div>
        <div className="mt-6 flex justify-center">
          <Link
            href="/"
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground shadow-sm transition-colors hover:opacity-90"
          >
            Browse remote jobs worldwide
            <ArrowRight className="ml-2 h-4 w-4" />
          </Link>
        </div>
      </section>

      {/* FAQ JSON-LD Schema */}
      <script
        id="faq-schema"
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "FAQPage",
            mainEntity: [
              {
                "@type": "Question",
                name: "How do I convert annual salary to hourly rate?",
                acceptedAnswer: {
                  "@type": "Answer",
                  text: "Divide your annual salary by the total hours worked per year (hours per week × weeks per year). This tool does the calculation automatically.",
                },
              },
              {
                "@type": "Question",
                name: "What is the standard calculation for hourly rate?",
                acceptedAnswer: {
                  "@type": "Answer",
                  text: "The standard full-time calculation uses 40 hours per week and 52 weeks per year, giving 2,080 working hours annually. Divide your salary by 2,080 to get your hourly rate.",
                },
              },
              {
                "@type": "Question",
                name: "Why does my hourly rate increase when I reduce weeks per year?",
                acceptedAnswer: {
                  "@type": "Answer",
                  text: "When you work fewer weeks but earn the same salary, each hour of work is worth more. This reflects the true value of your time when accounting for paid vacation or holidays.",
                },
              },
              {
                "@type": "Question",
                name: "Should I include overtime hours in the calculation?",
                acceptedAnswer: {
                  "@type": "Answer",
                  text: "For an accurate hourly rate, include only your regular contracted hours. If you regularly work overtime, your effective hourly rate is lower than the calculated amount.",
                },
              },
            ],
          }),
        }}
      />

      {/* Disclaimer */}
      <p className="mt-8 text-xs text-muted-foreground text-center">
        Estimates only. This calculator provides approximate figures for
        comparison purposes and is not financial advice.
      </p>
    </div>
  );
}
