export function buildJobPostingAggregate({
  role,
  salary,
  jobCount,
}: {
  role: string;
  salary: { min: number; max: number };
  jobCount: number;
}) {
  return {
    "@type": "MonetaryAmountDistribution",
    "name": `Remote ${role} salary range`,
    "currency": "USD",
    "minValue": salary.min,
    "maxValue": salary.max,
    "unitText": "YEAR",
    "jobCount": jobCount,
  };
}
