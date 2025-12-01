/**
 * Helper functions for SEO preview calculations
 */

export interface LengthStatus {
  length: number;
  status: string;
}

/**
 * Get title length status
 * - <= 30: "too short"
 * - 31-60: "good"
 * - > 60: "may be truncated"
 */
export function getTitleLengthStatus(
  title: string | undefined
): LengthStatus {
  const length = title?.length ?? 0;
  let status: string;

  if (length <= 30) {
    status = "too short";
  } else if (length <= 60) {
    status = "good";
  } else {
    status = "may be truncated";
  }

  return { length, status };
}

/**
 * Get description length status
 * - <= 70: "too short"
 * - 71-160: "good"
 * - > 160: "may be truncated"
 */
export function getDescriptionLengthStatus(
  description: string | undefined
): LengthStatus {
  const length = description?.length ?? 0;
  let status: string;

  if (length <= 70) {
    status = "too short";
  } else if (length <= 160) {
    status = "good";
  } else {
    status = "may be truncated";
  }

  return { length, status };
}

