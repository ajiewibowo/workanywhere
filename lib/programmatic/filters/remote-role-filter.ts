// lib/programmatic/filters/remote-role-filter.ts
"use server";

/**
 * RemoteRoleFilter v1
 * - KISS rule-based filter
 * - Menjaga registry berisi role yang masuk akal untuk remote
 * - Dipakai sebelum role slug masuk ke registry/enrichment
 */

const BLACKLIST_KEYWORDS = [
  "warehouse",
  "forklift",
  "facility",
  "facilities",
  "maintenance",
  "mechanic",
  "technician",
  "field-technician",
  "janitor",
  "cleaner",
  "housekeeper",
  "cook",
  "chef",
  "waiter",
  "barista",
  "manufacturing",
  "production-operator",
  "assembly",
  "construction",
  "welder",
  "laborer",
  "driver",
  "delivery",
  "courier",
  "security-guard",
  "guard",
  "plumber",
  "electrician",
  "warehouse-associate",
  "line-operator",
  "machine-operator",
  "maintenance-technician",
  "facilities-technician",
  "onsite",
  "nurse",
  "clinical",
  "dental",
  "lab-tech",
];

const WHITELIST_KEYWORDS = [
  "remote",
  "telehealth",
  "support",
  "customer-support",
  "customer-service",
  "success",
  "legal",
  "counsel",
  "attorney",
  "lawyer",
  "compliance",
  "finance",
  "accounting",
  "analyst",
  "bookkeeper",
  "payroll",
  "marketing",
  "growth",
  "content",
  "writer",
  "copywriter",
  "product",
  "manager",
  "project-manager",
  "program-manager",
  "data",
  "engineer",
  "developer",
  "designer",
  "ux",
  "ui",
  "recruiter",
  "talent-acquisition",
  "people-ops",
  "hr",
  "operations",
  "ops",
  "coordinator",
  "translator",
  "translation",
  "linguist",
  "localization",
  "editor",
  "qa",
  "quality-assurance",
  "analyst",
  "consultant",
  "strategist",
];

/**
 * v1 logic:
 * 1) Kalau ada keyword blacklist → drop (physical/onsite role)
 * 2) Kalau ada keyword whitelist → lolos (remote-friendly)
 * 3) Selain itu → lolos (v1 lebih permisif, nanti bisa diperketat)
 *
 * IMPORTANT: Blacklist dicheck DULU supaya "warehouse coordinator" kena drop
 * meskipun ada "coordinator" di whitelist
 */
export function isRemoteEligible(slugOrTitle: string): boolean {
  if (!slugOrTitle) return false;

  const s = slugOrTitle.toLowerCase();

  // Rule 1: blacklist check FIRST (physical work = instant drop)
  for (const kw of BLACKLIST_KEYWORDS) {
    if (!kw) continue;
    if (s.includes(kw)) {
      console.log(`[REMOTE_FILTER][DROP] "${slugOrTitle}" (match="${kw}")`);
      return false;
    }
  }

  // Rule 2: whitelist check (remote-friendly keywords)
  for (const kw of WHITELIST_KEYWORDS) {
    if (!kw) continue;
    if (s.includes(kw)) {
      return true;
    }
  }

  // Rule 3: default allow v1
  return true;
}
