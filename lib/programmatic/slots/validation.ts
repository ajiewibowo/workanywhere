// lib/programmatic/slots/validation.ts

import type { RoleSlotPayload } from "./types";

export function validateSlotJSON(slot: RoleSlotPayload): string[] {
  const errors: string[] = [];

  if (!slot.overview || slot.overview.length < 20) {
    errors.push("overview_missing");
  }

  if (!slot.keySkills || slot.keySkills.length < 3) {
    errors.push("skills_insufficient");
  }

  if (!slot.responsibilities || slot.responsibilities.length < 3) {
    errors.push("responsibilities_insufficient");
  }

  if (!slot.marketInsights || slot.marketInsights.length < 20) {
    errors.push("market_insights_missing");
  }

  return errors;
}
