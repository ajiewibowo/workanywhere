/**
 * Remote Job Offer Comparison (v1.0)
 * Pure function to compare 2–3 remote job offers
 * Reuses estimateAfterTaxIncome from remote-tax-calculator.ts
 */

import { estimateAfterTaxIncome } from "./remote-tax-calculator";

type Country =
  | "US" | "CA" | "MX"
  | "UK" | "DE" | "NL" | "FR" | "ES" | "IT" | "PT" | "IE" | "SE" | "NO" | "DK" | "FI" | "CH" | "PL"
  | "SG" | "AU" | "NZ" | "JP" | "KR" | "IN" | "ID" | "PH"
  | "OTHER";

type EmploymentType = "employee" | "contractor";

export interface JobOffer {
  country: Country;
  employmentType: EmploymentType;
  grossAnnualSalary: number;
}

export interface ComparedOffer {
  country: Country;
  employmentType: EmploymentType;
  grossAnnualSalary: number;
  netAnnualIncome: number;
  netMonthlyIncome: number;
  estimatedTaxRate: number;
  rankIndex: number;
}

export function compareJobOffers(offers: JobOffer[]): ComparedOffer[] {
  if (offers.length < 2 || offers.length > 3) {
    return [];
  }

  const results: Omit<ComparedOffer, "rankIndex">[] = offers.map((offer) => {
    const taxResult = estimateAfterTaxIncome({
      country: offer.country,
      grossAnnualIncome: offer.grossAnnualSalary,
      employmentType: offer.employmentType,
    });

    return {
      country: offer.country,
      employmentType: offer.employmentType,
      grossAnnualSalary: offer.grossAnnualSalary,
      netAnnualIncome: taxResult.netAnnualIncome,
      netMonthlyIncome: taxResult.netMonthlyIncome,
      estimatedTaxRate: taxResult.estimatedTaxRate,
    };
  });

  const sorted = [...results].sort((a, b) => b.netAnnualIncome - a.netAnnualIncome);

  return results.map((result) => ({
    ...result,
    rankIndex: sorted.findIndex((s) => s === result) + 1,
  }));
}
