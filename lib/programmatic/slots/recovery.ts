// lib/programmatic/slots/recovery.ts

import type { RoleSlotPayload } from "./types";

export function autoFillSlot(slot: Partial<RoleSlotPayload>): RoleSlotPayload {
  return {
    overview: slot.overview || "This role plays a critical function in the company's workflows.",
    keySkills: slot.keySkills?.length ? slot.keySkills : ["Communication", "Collaboration", "Problem-solving"],
    responsibilities: slot.responsibilities?.length
      ? slot.responsibilities
      : ["Contribute to team processes", "Support core workflows", "Assist in documentation"],
    marketInsights: slot.marketInsights || "This role continues to see steady demand across various industries.",
    faq: slot.faq || [],
    salary: slot.salary || {
      low: null,
      median: null,
      high: null,
      currency: "USD",
    },
    marketFacts: slot.marketFacts || {
      demandYoY: null,
      techStacks: [],
      hiringCompanies: [],
      salaryRange: { low: null, high: null },
    },
    skillInsights: slot.skillInsights || {
      summary: "",
      topSkills: [],
    },
    marketSignals: slot.marketSignals || "",
    relatedRoles: slot.relatedRoles || [],
  };
}
