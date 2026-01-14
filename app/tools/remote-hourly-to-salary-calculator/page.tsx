import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";

export const metadata: Metadata = {
  title: "Remote Hourly to Salary Calculator – WorkAnywhere.pro",
  description:
    "Convert your hourly rate to annual and monthly salary. Calculate your expected earnings as a remote worker with this simple tool.",
  openGraph: {
    title: "Remote Hourly to Salary Calculator – WorkAnywhere.pro",
    description:
      "Convert your hourly rate to annual and monthly salary. Calculate your expected earnings as a remote worker.",
    url: "https://www.workanywhere.pro/tools/remote-hourly-to-salary-calculator",
    type: "website",
  },
};

interface PageProps {
  searchParams: Promise<{
    hourly?: string;
    hours?: string;
    weeks?: string;
  }>;
}

export default async function RemoteHourlyToSalaryCalculatorPage({
  searchParams,
}: PageProps) {
  const params = await searchParams;

  const hourlyRate = params.hourly ? parseFloat(params.hourly) : null;
  const hoursPerWeek = params.hours ? parseFloat(params.hours) : 40;
  const weeksPerYear = params.weeks ? parseFloat(params.weeks) : 52;

  const hasValidInput =
    hourlyRate !== null &&
    hourlyRate > 0 &&
    hoursPerWeek > 0 &&
    weeksPerYear > 0;

  const annualSalary = hasValidInput
    ? hourlyRate * hoursPerWeek * weeksPerYear
    : null;
  const monthlySalary = annualSalary ? annualSalary / 12 : null;

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 md:py-16">
      <div className="space-y-3 mb-8">
        <h1 className="text-2xl font-semibold tracking-tight md:text-3xl">
          Remote Hourly to Salary Calculator
        </h1>
        <p className="max-w-2xl text-sm text-muted-foreground md:text-base">
          Convert your hourly rate into annual and monthly salary estimates.
          Enter your rate and working hours to see what you could earn as a
          remote worker.
        </p>
      </div>

      <form
        method="GET"
        className="space-y-6 rounded-2xl border border-border bg-card/60 p-6 md:p-8"
      >
        <div className="grid gap-4 md:grid-cols-3">
          <div className="space-y-2">
            <label
              htmlFor="hourly"
              className="text-sm font-medium text-foreground"
            >
              Hourly Rate (USD)
            </label>
            <input
              id="hourly"
              name="hourly"
              type="number"
              min="0.01"
              step="0.01"
              defaultValue={hourlyRate || ""}
              placeholder="e.g. 50"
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
          Calculate Salary
        </button>
      </form>

      {annualSalary !== null && monthlySalary !== null && (
        <div className="mt-8 rounded-2xl border border-emerald-500/30 bg-gradient-to-r from-emerald-500/15 via-emerald-400/10 to-teal-500/20 p-6 md:p-8">
          <h2 className="text-lg font-semibold tracking-tight md:text-xl mb-4">
            Your Estimated Salary
          </h2>
          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-1">
              <p className="text-sm text-muted-foreground">Annual Salary</p>
              <p className="text-2xl font-semibold text-foreground">
                $
                {annualSalary.toLocaleString("en-US", {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                })}
              </p>
            </div>
            <div className="space-y-1">
              <p className="text-sm text-muted-foreground">Monthly Salary</p>
              <p className="text-2xl font-semibold text-foreground">
                $
                {monthlySalary.toLocaleString("en-US", {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                })}
              </p>
            </div>
          </div>
          <p className="mt-4 text-xs text-muted-foreground">
            Based on ${hourlyRate}/hour × {hoursPerWeek} hours/week ×{" "}
            {weeksPerYear} weeks/year.
          </p>
        </div>
      )}

      {/* SEO Section */}
      <section className="mt-12 space-y-4">
        <h2 className="text-lg font-semibold tracking-tight md:text-xl">
          Why Convert Hourly Rate to Salary?
        </h2>
        <p className="text-sm text-muted-foreground md:text-base">
          Many remote job listings show hourly rates, while others display annual
          salaries. Converting between these formats helps you compare
          opportunities accurately and understand your true earning potential
          across different roles and companies.
        </p>
        <p className="text-sm text-muted-foreground md:text-base">
          Remote workers often have flexible schedules, which means your actual
          annual income depends on how many hours you work each week and how many
          weeks you work per year. This calculator lets you adjust these
          variables to match your preferred working arrangement.
        </p>
        <p className="text-sm text-muted-foreground md:text-base">
          Whether you are negotiating a contract rate or evaluating a full-time
          offer, knowing the equivalent salary helps you make informed decisions
          about your remote career.
        </p>
      </section>

      {/* FAQ Section */}
      <section className="mt-12 space-y-6">
        <h2 className="text-lg font-semibold tracking-tight md:text-xl">
          Hourly to Salary Calculator – Frequently Asked Questions
        </h2>
        <div className="space-y-4">
          <div className="space-y-2">
            <h3 className="text-sm font-medium text-foreground">
              How do I convert an hourly rate to annual salary?
            </h3>
            <p className="text-sm text-muted-foreground">
              Multiply your hourly rate by hours per week and weeks per year.
              This tool does the calculation automatically.
            </p>
          </div>
          <div className="space-y-2">
            <h3 className="text-sm font-medium text-foreground">
              What hours per week should I use?
            </h3>
            <p className="text-sm text-muted-foreground">
              Most full-time roles use 40 hours per week, but you can adjust
              this for part-time or flexible schedules.
            </p>
          </div>
          <div className="space-y-2">
            <h3 className="text-sm font-medium text-foreground">
              Why does the yearly salary change when I adjust weeks per year?
            </h3>
            <p className="text-sm text-muted-foreground">
              Taking unpaid leave, vacations, or contract breaks reduces the
              total weeks worked, which lowers annual income.
            </p>
          </div>
          <div className="space-y-2">
            <h3 className="text-sm font-medium text-foreground">
              Is hourly or salary better for remote jobs?
            </h3>
            <p className="text-sm text-muted-foreground">
              It depends on flexibility, benefits, and total compensation.
              Converting hourly rates to salary helps you compare offers fairly.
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
                name: "How do I convert an hourly rate to annual salary?",
                acceptedAnswer: {
                  "@type": "Answer",
                  text: "Multiply your hourly rate by hours per week and weeks per year. This tool does the calculation automatically.",
                },
              },
              {
                "@type": "Question",
                name: "What hours per week should I use?",
                acceptedAnswer: {
                  "@type": "Answer",
                  text: "Most full-time roles use 40 hours per week, but you can adjust this for part-time or flexible schedules.",
                },
              },
              {
                "@type": "Question",
                name: "Why does the yearly salary change when I adjust weeks per year?",
                acceptedAnswer: {
                  "@type": "Answer",
                  text: "Taking unpaid leave, vacations, or contract breaks reduces the total weeks worked, which lowers annual income.",
                },
              },
              {
                "@type": "Question",
                name: "Is hourly or salary better for remote jobs?",
                acceptedAnswer: {
                  "@type": "Answer",
                  text: "It depends on flexibility, benefits, and total compensation. Converting hourly rates to salary helps you compare offers fairly.",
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
