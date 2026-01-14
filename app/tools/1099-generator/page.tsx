import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { PrintButton } from "./print-button";

export const metadata: Metadata = {
  title: "1099 Generator for Remote Contractors – WorkAnywhere.pro",
  description:
    "Free 1099-NEC generator for remote contractors. Create printable 1099 forms for freelancers and independent workers. No filing, no login required.",
  openGraph: {
    title: "1099 Generator for Remote Contractors – WorkAnywhere.pro",
    description:
      "Free 1099-NEC generator for remote contractors. Create printable 1099 forms for freelancers and independent workers.",
    url: "https://www.workanywhere.pro/tools/1099-generator",
    type: "website",
  },
};

interface PageProps {
  searchParams: Promise<{
    taxYear?: string;
    payerName?: string;
    payerAddress?: string;
    payerEin?: string;
    contractorName?: string;
    contractorAddress?: string;
    contractorTin?: string;
    compensation?: string;
  }>;
}

const currentYear = new Date().getFullYear();
const taxYears = [currentYear - 1, currentYear - 2, currentYear - 3];

function formatEin(ein: string) {
  const digits = ein.replace(/\D/g, "");
  if (digits.length >= 2) {
    return `${digits.slice(0, 2)}-${digits.slice(2, 9)}`;
  }
  return digits;
}

function formatTin(tin: string) {
  const digits = tin.replace(/\D/g, "");
  if (digits.length === 9) {
    if (tin.includes("-") && tin.indexOf("-") === 3) {
      return `${digits.slice(0, 3)}-${digits.slice(3, 5)}-${digits.slice(5)}`;
    }
    return `${digits.slice(0, 2)}-${digits.slice(2)}`;
  }
  return tin;
}

function formatCurrency(value: string) {
  const num = parseFloat(value);
  if (isNaN(num)) return "0.00";
  return num.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

export default async function Form1099GeneratorPage({
  searchParams,
}: PageProps) {
  const params = await searchParams;

  const taxYear = params.taxYear || String(currentYear - 1);
  const payerName = params.payerName || "";
  const payerAddress = params.payerAddress || "";
  const payerEin = params.payerEin || "";
  const contractorName = params.contractorName || "";
  const contractorAddress = params.contractorAddress || "";
  const contractorTin = params.contractorTin || "";
  const compensation = params.compensation || "";

  const hasValidInput =
    payerName &&
    payerAddress &&
    payerEin &&
    contractorName &&
    contractorAddress &&
    contractorTin &&
    compensation;

  return (
    <>
      <div className="mx-auto max-w-4xl px-4 py-10 md:py-16 print:hidden">
        <div className="space-y-3 mb-8">
          <h1 className="text-2xl font-semibold tracking-tight md:text-3xl">
            1099 Generator for Remote Contractors
          </h1>
          <p className="max-w-2xl text-sm text-muted-foreground md:text-base">
            Generate a 1099-NEC form preview for your remote contractors. Fill
            in the details below to create a printable form for your records.
            This tool is for informational purposes only.
          </p>
        </div>

        <form
          method="GET"
          className="space-y-6 rounded-2xl border border-border bg-card/60 p-6 md:p-8"
        >
          <div className="space-y-2">
            <label
              htmlFor="taxYear"
              className="text-sm font-medium text-foreground"
            >
              Tax Year
            </label>
            <select
              id="taxYear"
              name="taxYear"
              defaultValue={taxYear}
              className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
              required
            >
              {taxYears.map((year) => (
                <option key={year} value={year}>
                  {year}
                </option>
              ))}
            </select>
          </div>

          <div className="border-t border-border pt-6">
            <h2 className="text-sm font-semibold text-foreground mb-4">
              Payer Information (Your Business)
            </h2>
            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <label
                  htmlFor="payerName"
                  className="text-sm font-medium text-foreground"
                >
                  Payer Name
                </label>
                <input
                  id="payerName"
                  name="payerName"
                  type="text"
                  defaultValue={payerName}
                  placeholder="Your Business Name"
                  className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                  required
                />
              </div>
              <div className="space-y-2">
                <label
                  htmlFor="payerEin"
                  className="text-sm font-medium text-foreground"
                >
                  Payer EIN
                </label>
                <input
                  id="payerEin"
                  name="payerEin"
                  type="text"
                  defaultValue={payerEin}
                  placeholder="XX-XXXXXXX"
                  className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                  required
                />
              </div>
              <div className="space-y-2 md:col-span-2">
                <label
                  htmlFor="payerAddress"
                  className="text-sm font-medium text-foreground"
                >
                  Payer Address
                </label>
                <input
                  id="payerAddress"
                  name="payerAddress"
                  type="text"
                  defaultValue={payerAddress}
                  placeholder="Street, City, State ZIP"
                  className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                  required
                />
              </div>
            </div>
          </div>

          <div className="border-t border-border pt-6">
            <h2 className="text-sm font-semibold text-foreground mb-4">
              Contractor Information (Recipient)
            </h2>
            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <label
                  htmlFor="contractorName"
                  className="text-sm font-medium text-foreground"
                >
                  Contractor Name
                </label>
                <input
                  id="contractorName"
                  name="contractorName"
                  type="text"
                  defaultValue={contractorName}
                  placeholder="Contractor Name or Business"
                  className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                  required
                />
              </div>
              <div className="space-y-2">
                <label
                  htmlFor="contractorTin"
                  className="text-sm font-medium text-foreground"
                >
                  Contractor SSN or EIN
                </label>
                <input
                  id="contractorTin"
                  name="contractorTin"
                  type="text"
                  defaultValue={contractorTin}
                  placeholder="XXX-XX-XXXX or XX-XXXXXXX"
                  className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                  required
                />
              </div>
              <div className="space-y-2 md:col-span-2">
                <label
                  htmlFor="contractorAddress"
                  className="text-sm font-medium text-foreground"
                >
                  Contractor Address
                </label>
                <input
                  id="contractorAddress"
                  name="contractorAddress"
                  type="text"
                  defaultValue={contractorAddress}
                  placeholder="Street, City, State ZIP"
                  className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                  required
                />
              </div>
            </div>
          </div>

          <div className="border-t border-border pt-6">
            <h2 className="text-sm font-semibold text-foreground mb-4">
              Payment Information
            </h2>
            <div className="space-y-2 max-w-sm">
              <label
                htmlFor="compensation"
                className="text-sm font-medium text-foreground"
              >
                Nonemployee Compensation (USD)
              </label>
              <input
                id="compensation"
                name="compensation"
                type="number"
                min="0"
                step="0.01"
                defaultValue={compensation}
                placeholder="0.00"
                className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                required
              />
              <p className="text-xs text-muted-foreground">
                Total amount paid to contractor during tax year
              </p>
            </div>
          </div>

          <button
            type="submit"
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground shadow-sm transition-colors hover:opacity-90"
          >
            Generate 1099
          </button>
        </form>

        {hasValidInput && (
          <div className="mt-8 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold tracking-tight md:text-xl">
                1099-NEC Preview
              </h2>
              <PrintButton />
            </div>

            <div className="rounded-2xl border border-border bg-white p-6 md:p-8 text-black">
              <div className="border-2 border-black">
                <div className="flex border-b-2 border-black">
                  <div className="w-1/2 border-r-2 border-black p-3">
                    <p className="text-[10px] text-gray-600 uppercase">
                      Payer&apos;s Name, Street Address, City or Town, State or
                      Province, Country, ZIP or Foreign Postal Code, and
                      Telephone No.
                    </p>
                    <p className="mt-1 text-sm font-medium">{payerName}</p>
                    <p className="text-sm">{payerAddress}</p>
                  </div>
                  <div className="w-1/2 p-3">
                    <div className="flex justify-between items-start">
                      <div>
                        <p className="text-[10px] text-gray-600 uppercase">
                          Payer&apos;s TIN
                        </p>
                        <p className="text-sm font-medium">
                          {formatEin(payerEin)}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-xs font-bold">
                          Form <span className="text-lg">1099-NEC</span>
                        </p>
                        <p className="text-[10px] text-gray-600">{taxYear}</p>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="flex border-b-2 border-black">
                  <div className="w-1/2 border-r-2 border-black p-3">
                    <p className="text-[10px] text-gray-600 uppercase">
                      Recipient&apos;s TIN
                    </p>
                    <p className="text-sm font-medium">
                      {formatTin(contractorTin)}
                    </p>
                  </div>
                  <div className="w-1/2 p-3">
                    <p className="text-[10px] text-gray-600 uppercase">
                      Nonemployee Compensation
                    </p>
                    <p className="text-lg font-bold">
                      ${formatCurrency(compensation)}
                    </p>
                  </div>
                </div>

                <div className="flex border-b-2 border-black">
                  <div className="w-full p-3">
                    <p className="text-[10px] text-gray-600 uppercase">
                      Recipient&apos;s Name
                    </p>
                    <p className="text-sm font-medium">{contractorName}</p>
                  </div>
                </div>

                <div className="flex">
                  <div className="w-full p-3">
                    <p className="text-[10px] text-gray-600 uppercase">
                      Street Address (Including Apt. No.)
                    </p>
                    <p className="text-sm">{contractorAddress}</p>
                  </div>
                </div>

                <div className="border-t-2 border-black p-3 bg-gray-50">
                  <p className="text-[10px] text-center text-gray-600">
                    This is Copy B - For Recipient&apos;s Records. This is NOT
                    an official IRS form.
                  </p>
                </div>
              </div>
            </div>

            <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-4">
              <p className="text-sm text-amber-700 dark:text-amber-400">
                <strong>Disclaimer:</strong> This tool does not file with the
                IRS. The generated form is for informational and record-keeping
                purposes only. For official filing, use IRS-approved methods or
                consult a tax professional.
              </p>
            </div>
          </div>
        )}

        <section className="mt-12 space-y-4">
          <h2 className="text-lg font-semibold tracking-tight md:text-xl">
            What is Form 1099-NEC?
          </h2>
          <p className="text-sm text-muted-foreground md:text-base">
            Form 1099-NEC (Nonemployee Compensation) is used by businesses to
            report payments of $600 or more made to independent contractors,
            freelancers, and other non-employees during a tax year. This form
            replaced Box 7 of Form 1099-MISC starting in tax year 2020.
          </p>
          <p className="text-sm text-muted-foreground md:text-base">
            As a payer, you must provide Copy B to the recipient by January 31
            and file Copy A with the IRS. This generator helps you create a
            preview of the form for your records, but official filing must be
            done through IRS-approved channels.
          </p>
        </section>

        <section className="mt-12 space-y-6">
          <h2 className="text-lg font-semibold tracking-tight md:text-xl">
            1099 Generator – Frequently Asked Questions
          </h2>
          <div className="space-y-4">
            <div className="space-y-2">
              <h3 className="text-sm font-medium text-foreground">
                What is a 1099-NEC?
              </h3>
              <p className="text-sm text-muted-foreground">
                Form 1099-NEC is an IRS tax form used to report nonemployee
                compensation. If you paid an independent contractor, freelancer,
                or other self-employed worker $600 or more during the tax year,
                you generally need to issue them a 1099-NEC.
              </p>
            </div>
            <div className="space-y-2">
              <h3 className="text-sm font-medium text-foreground">
                Who needs to issue a 1099?
              </h3>
              <p className="text-sm text-muted-foreground">
                Businesses and self-employed individuals who paid $600 or more
                to a non-employee for services during the tax year must issue a
                1099-NEC. This includes payments to freelancers, consultants,
                remote contractors, and other independent workers.
              </p>
            </div>
            <div className="space-y-2">
              <h3 className="text-sm font-medium text-foreground">
                Does this tool file with the IRS?
              </h3>
              <p className="text-sm text-muted-foreground">
                No. This tool generates a preview of Form 1099-NEC for your
                records only. It does not submit any information to the IRS. For
                official e-filing, use IRS FIRE system, approved tax software,
                or consult a tax professional.
              </p>
            </div>
            <div className="space-y-2">
              <h3 className="text-sm font-medium text-foreground">
                Is this tool free?
              </h3>
              <p className="text-sm text-muted-foreground">
                Yes, this 1099 generator is completely free to use. No account
                or payment is required. Your data is processed locally in your
                browser and is not stored or transmitted anywhere.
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

        <p className="mt-8 text-xs text-muted-foreground text-center">
          For informational purposes only. This tool does not provide tax
          advice. Consult a qualified tax professional for filing requirements.
        </p>
      </div>

      {/* Print-only preview */}
      {hasValidInput && (
        <div id="print-area" className="hidden print:block p-8">
          <div className="border-2 border-black max-w-2xl mx-auto">
            <div className="flex border-b-2 border-black">
              <div className="w-1/2 border-r-2 border-black p-3">
                <p className="text-[10px] text-gray-600 uppercase">
                  Payer&apos;s Name, Street Address, City or Town, State or
                  Province, Country, ZIP or Foreign Postal Code, and Telephone
                  No.
                </p>
                <p className="mt-1 text-sm font-medium">{payerName}</p>
                <p className="text-sm">{payerAddress}</p>
              </div>
              <div className="w-1/2 p-3">
                <div className="flex justify-between items-start">
                  <div>
                    <p className="text-[10px] text-gray-600 uppercase">
                      Payer&apos;s TIN
                    </p>
                    <p className="text-sm font-medium">{formatEin(payerEin)}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-xs font-bold">
                      Form <span className="text-lg">1099-NEC</span>
                    </p>
                    <p className="text-[10px] text-gray-600">{taxYear}</p>
                  </div>
                </div>
              </div>
            </div>

            <div className="flex border-b-2 border-black">
              <div className="w-1/2 border-r-2 border-black p-3">
                <p className="text-[10px] text-gray-600 uppercase">
                  Recipient&apos;s TIN
                </p>
                <p className="text-sm font-medium">
                  {formatTin(contractorTin)}
                </p>
              </div>
              <div className="w-1/2 p-3">
                <p className="text-[10px] text-gray-600 uppercase">
                  Nonemployee Compensation
                </p>
                <p className="text-lg font-bold">
                  ${formatCurrency(compensation)}
                </p>
              </div>
            </div>

            <div className="flex border-b-2 border-black">
              <div className="w-full p-3">
                <p className="text-[10px] text-gray-600 uppercase">
                  Recipient&apos;s Name
                </p>
                <p className="text-sm font-medium">{contractorName}</p>
              </div>
            </div>

            <div className="flex">
              <div className="w-full p-3">
                <p className="text-[10px] text-gray-600 uppercase">
                  Street Address (Including Apt. No.)
                </p>
                <p className="text-sm">{contractorAddress}</p>
              </div>
            </div>

            <div className="border-t-2 border-black p-3 bg-gray-50">
              <p className="text-[10px] text-center text-gray-600">
                This is Copy B - For Recipient&apos;s Records. This is NOT an
                official IRS form.
              </p>
            </div>
          </div>

          <p className="mt-4 text-xs text-center text-gray-500">
            Generated by WorkAnywhere.pro - For informational purposes only
          </p>
        </div>
      )}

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
                name: "What is a 1099-NEC?",
                acceptedAnswer: {
                  "@type": "Answer",
                  text: "Form 1099-NEC is an IRS tax form used to report nonemployee compensation. If you paid an independent contractor, freelancer, or other self-employed worker $600 or more during the tax year, you generally need to issue them a 1099-NEC.",
                },
              },
              {
                "@type": "Question",
                name: "Who needs to issue a 1099?",
                acceptedAnswer: {
                  "@type": "Answer",
                  text: "Businesses and self-employed individuals who paid $600 or more to a non-employee for services during the tax year must issue a 1099-NEC. This includes payments to freelancers, consultants, remote contractors, and other independent workers.",
                },
              },
              {
                "@type": "Question",
                name: "Does this tool file with the IRS?",
                acceptedAnswer: {
                  "@type": "Answer",
                  text: "No. This tool generates a preview of Form 1099-NEC for your records only. It does not submit any information to the IRS. For official e-filing, use IRS FIRE system, approved tax software, or consult a tax professional.",
                },
              },
              {
                "@type": "Question",
                name: "Is this tool free?",
                acceptedAnswer: {
                  "@type": "Answer",
                  text: "Yes, this 1099 generator is completely free to use. No account or payment is required. Your data is processed locally in your browser and is not stored or transmitted anywhere.",
                },
              },
            ],
          }),
        }}
      />
    </>
  );
}
