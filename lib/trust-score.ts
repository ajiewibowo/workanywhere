/**
 * Trust Score module
 *
 * - Input: job+company signals (all optional)
 * - Output: normalized score 0–100 + level bucket + human-readable reasons
 * - Pure function, no I/O
 *
 * NOTE:
 *  - Angka-angka weight mudah di-tune nanti
 *  - Module ini belum di-wire ke UI / job cards
 */

// ============================================================================
// LANGKAH 1 – Define types dasar
// ============================================================================

export type TrustScoreLevel = 'low' | 'medium' | 'high' | 'very_high';

export interface TrustScoreInput {
  job: {
    createdAt?: string | null;
    salaryRaw?: string | null;
    isHighSalary?: boolean;
    isRemoteOrRemoteFirst?: boolean;
    description?: string | null;
  };
  company?: {
    createdAt?: string | null;
    openPositionsCount?: number | null;
    isVerifiedAts?: boolean;
    hasLogo?: boolean;
    hasDomain?: boolean;
  };
}

export interface TrustScoreResult {
  score: number;           // 0–100, sudah di-clamp
  level: TrustScoreLevel;  // bucket UI
  reasons: string[];       // alasan kenapa skornya segitu
}

// ============================================================================
// LANGKAH 2 – Helper date & clamp
// ============================================================================

function parseDate(input?: string | null): Date | null {
  if (!input) return null;
  const d = new Date(input);
  return isNaN(d.getTime()) ? null : d;
}

function differenceInDaysSafe(from: Date, to: Date): number {
  const diffMs = to.getTime() - from.getTime();
  return diffMs / (1000 * 60 * 60 * 24);
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

// ============================================================================
// LANGKAH 3 – Fungsi utama calculateTrustScore
// ============================================================================

export function calculateTrustScore(input: TrustScoreInput): TrustScoreResult {
  let score = 50; // baseline netral
  const reasons: string[] = [];
  const now = new Date();

  const { job, company } = input;

  // --------------------------------------------------------------------------
  // 3.A Employer age
  // --------------------------------------------------------------------------
  const companyCreatedAt = parseDate(company?.createdAt);
  if (companyCreatedAt) {
    const daysSinceCreation = differenceInDaysSafe(companyCreatedAt, now);

    if (daysSinceCreation >= 365) {
      score += 10;
      reasons.push('Employer established (1+ years).');
    } else if (daysSinceCreation >= 90) {
      score += 6;
      reasons.push('Employer operating for 3+ months.');
    } else if (daysSinceCreation >= 30) {
      score += 3;
      reasons.push('Employer operating for 1+ month.');
    } else if (daysSinceCreation >= 7) {
      score += 1;
      reasons.push('New employer (1–4 weeks old).');
    } else if (daysSinceCreation >= 0) {
      reasons.push('Very new employer.');
    }
  }

  // --------------------------------------------------------------------------
  // 3.B Open positions
  // --------------------------------------------------------------------------
  const openPositions = company?.openPositionsCount;
  if (openPositions !== undefined && openPositions !== null) {
    if (openPositions === 0) {
      score -= 5;
      reasons.push('No open positions detected.');
    } else if (openPositions >= 1 && openPositions <= 2) {
      score += 2;
      reasons.push('Small active hiring footprint.');
    } else if (openPositions >= 3 && openPositions <= 9) {
      score += 4;
      reasons.push('Moderate hiring activity.');
    } else if (openPositions >= 10) {
      score += 6;
      reasons.push('High hiring activity (many open roles).');
    }
  }

  // --------------------------------------------------------------------------
  // 3.C Verified via ATS
  // --------------------------------------------------------------------------
  if (company?.isVerifiedAts === true) {
    score += 10;
    reasons.push('Verified via ATS integration.');
  }

  // --------------------------------------------------------------------------
  // 3.D Logo & domain
  // --------------------------------------------------------------------------
  if (company?.hasLogo === true) {
    score += 3;
    reasons.push('Company logo present.');
  }
  if (company?.hasDomain === true) {
    score += 3;
    reasons.push('Company website/domain present.');
  }

  // --------------------------------------------------------------------------
  // 3.E Job recency
  // --------------------------------------------------------------------------
  const jobCreatedAt = parseDate(job.createdAt);
  if (jobCreatedAt) {
    const daysSincePosted = differenceInDaysSafe(jobCreatedAt, now);

    if (daysSincePosted < 3) {
      score += 4;
      reasons.push('Very recent job posting (<3 days).');
    } else if (daysSincePosted >= 3 && daysSincePosted <= 7) {
      score += 2;
      reasons.push('Recent job posting (<1 week).');
    } else if (daysSincePosted >= 31 && daysSincePosted < 90) {
      score -= 5;
      reasons.push('Older job posting (>30 days).');
    } else if (daysSincePosted >= 90) {
      score -= 10;
      reasons.push('Stale job posting (>90 days).');
    }
    // 8–30 hari → no change
  }

  // --------------------------------------------------------------------------
  // 3.F Salary
  // --------------------------------------------------------------------------
  if (job.salaryRaw && job.salaryRaw.trim().length > 0) {
    score += 4;
    reasons.push('Salary information disclosed.');
  }
  if (job.isHighSalary === true) {
    score += 3;
    reasons.push('Compensation at high end of range.');
  }

  // --------------------------------------------------------------------------
  // 3.G Remote & description quality
  // --------------------------------------------------------------------------
  if (job.isRemoteOrRemoteFirst === true) {
    score += 3;
    reasons.push('Remote or remote-first role.');
  }

  const descriptionLength = job.description?.trim().length ?? 0;
  if (descriptionLength > 0 && descriptionLength < 200) {
    score -= 4;
    reasons.push('Very short job description.');
  } else if (descriptionLength >= 800) {
    score += 3;
    reasons.push('Comprehensive job description.');
  }

  // --------------------------------------------------------------------------
  // 3.H Clamp & level
  // --------------------------------------------------------------------------
  score = Math.round(clamp(score, 0, 100));

  let level: TrustScoreLevel;
  if (score < 40) {
    level = 'low';
  } else if (score < 70) {
    level = 'medium';
  } else if (score < 85) {
    level = 'high';
  } else {
    level = 'very_high';
  }

  return { score, level, reasons };
}
