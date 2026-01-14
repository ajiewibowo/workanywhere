/**
 * Remote After-Tax Income Calculator (v1.1)
 * SIMPLE FLAT ESTIMATION - Not legally accurate
 * For comparison purposes only
 */

type Country =
  | 'US' | 'CA' | 'MX'                                    // North America
  | 'UK' | 'DE' | 'NL' | 'FR' | 'ES' | 'IT' | 'PT'       // Europe
  | 'IE' | 'SE' | 'NO' | 'DK' | 'FI' | 'CH' | 'PL'       // Europe cont.
  | 'SG' | 'AU' | 'NZ' | 'JP' | 'KR' | 'IN' | 'ID' | 'PH' // APAC
  | 'OTHER';                                              // Fallback

type EmploymentType = 'employee' | 'contractor';

interface TaxEstimateInput {
  country: Country;
  grossAnnualIncome: number;
  employmentType: EmploymentType;
}

interface TaxEstimateResult {
  netAnnualIncome: number;
  netMonthlyIncome: number;
  estimatedTaxRate: number;
}

const TAX_RATES: Record<Country, Record<EmploymentType, number>> = {
  // North America
  US: { employee: 0.30, contractor: 0.35 },
  CA: { employee: 0.27, contractor: 0.32 },
  MX: { employee: 0.25, contractor: 0.30 },

  // Europe
  UK: { employee: 0.28, contractor: 0.33 },
  DE: { employee: 0.33, contractor: 0.38 },
  NL: { employee: 0.31, contractor: 0.36 },
  FR: { employee: 0.32, contractor: 0.37 },
  ES: { employee: 0.30, contractor: 0.35 },
  IT: { employee: 0.31, contractor: 0.36 },
  PT: { employee: 0.26, contractor: 0.31 },
  IE: { employee: 0.27, contractor: 0.32 },
  SE: { employee: 0.30, contractor: 0.35 },
  NO: { employee: 0.31, contractor: 0.36 },
  DK: { employee: 0.32, contractor: 0.37 },
  FI: { employee: 0.31, contractor: 0.36 },
  CH: { employee: 0.22, contractor: 0.27 },
  PL: { employee: 0.24, contractor: 0.29 },

  // APAC
  SG: { employee: 0.20, contractor: 0.22 },
  AU: { employee: 0.29, contractor: 0.34 },
  NZ: { employee: 0.28, contractor: 0.33 },
  JP: { employee: 0.30, contractor: 0.35 },
  KR: { employee: 0.29, contractor: 0.34 },
  IN: { employee: 0.25, contractor: 0.30 },
  ID: { employee: 0.25, contractor: 0.30 },
  PH: { employee: 0.24, contractor: 0.29 },

  // Default fallback
  OTHER: { employee: 0.30, contractor: 0.35 },
};

export function estimateAfterTaxIncome(input: TaxEstimateInput): TaxEstimateResult {
  const { country, grossAnnualIncome, employmentType } = input;

  const taxRate = TAX_RATES[country]?.[employmentType] ?? TAX_RATES.OTHER[employmentType];
  const netAnnualIncome = grossAnnualIncome * (1 - taxRate);
  const netMonthlyIncome = netAnnualIncome / 12;

  return {
    netAnnualIncome: Math.round(netAnnualIncome * 100) / 100,
    netMonthlyIncome: Math.round(netMonthlyIncome * 100) / 100,
    estimatedTaxRate: taxRate,
  };
}
