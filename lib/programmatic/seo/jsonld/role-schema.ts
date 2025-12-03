export function buildRoleSchema({
  role,
  description,
  skills,
  seniority,
  coreTech,
  remoteFriendly,
}: {
  role: string;
  description: string;
  skills: string[];
  seniority: string;
  coreTech: string[];
  remoteFriendly: boolean;
}) {
  return {
    "@type": "Occupation",
    "name": role,
    "description": description,
    "skills": skills,
    "estimatedSalary": {
      "@type": "MonetaryAmountDistribution",
      "currency": "USD"
    },
    "occupationalCategory": seniority,
    "relevantOccupation": coreTech,
    "remote": remoteFriendly,
  };
}
