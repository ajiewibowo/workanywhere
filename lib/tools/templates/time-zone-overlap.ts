// lib/tools/templates/time-zone-overlap.ts
// Template for Time Zone Overlap Calculator Tool (v1)

import type { ToolDefinition } from "../engine";

export const timeZoneOverlapCalculator: ToolDefinition = {
  slug: "time-zone-overlap",
  name: "Time Zone Overlap Calculator",
  description:
    "Find the best meeting times for remote teams across different time zones. Calculate working hours overlap for better collaboration.",
  instructions: [
    "Enter your time zone (e.g., Asia/Jakarta)",
    "Enter your teammate's time zone (e.g., America/New_York)",
    "Specify working hours range (e.g., 9 AM - 5 PM)",
    "See the overlap schedule and best meeting times",
  ],
  async generate(input: string) {
    if (!input) return "Please provide time zone information.";

    try {
      const parsed = JSON.parse(input);
      const {
        userTimeZone = "UTC",
        teammateTimeZone = "UTC",
        startHour = 9,
        endHour = 17,
      } = parsed;

      if (typeof startHour !== "number" || typeof endHour !== "number") {
        return "Invalid input: hours must be numbers.";
      }

      if (startHour < 0 || startHour > 23 || endHour < 0 || endHour > 23) {
        return "Invalid input: hours must be between 0 and 23.";
      }

      if (startHour >= endHour) {
        return "Invalid input: start hour must be before end hour.";
      }

      // Calculate time zone offset difference (simplified)
      // Note: This is a basic implementation. For production, use date-fns-tz or similar
      const now = new Date();
      const userDate = new Date(
        now.toLocaleString("en-US", { timeZone: userTimeZone })
      );
      const teammateDate = new Date(
        now.toLocaleString("en-US", { timeZone: teammateTimeZone })
      );
      const offsetDiff = Math.round(
        (userDate.getTime() - teammateDate.getTime()) / (1000 * 60 * 60)
      );

      const result = [
        `🌍 Time Zone Overlap Analysis`,
        ``,
        `Your Time Zone: ${userTimeZone}`,
        `Teammate's Time Zone: ${teammateTimeZone}`,
        `Working Hours: ${startHour}:00 - ${endHour}:00`,
        ``,
        `⏰ Overlap Schedule:`,
        ``,
      ];

      // Generate overlap hours
      const overlapHours: string[] = [];
      for (let hour = startHour; hour < endHour; hour++) {
        const teammateHour = hour - offsetDiff;
        const adjustedTeammateHour =
          ((teammateHour % 24) + 24) % 24; // Handle negative hours

        const userTime = `${hour.toString().padStart(2, "0")}:00`;
        const teammateTime = `${adjustedTeammateHour.toString().padStart(2, "0")}:00`;

        // Check if it's within working hours for both
        if (
          adjustedTeammateHour >= startHour &&
          adjustedTeammateHour < endHour
        ) {
          overlapHours.push(
            `✅ ${userTime} (your time) = ${teammateTime} (teammate's time)`
          );
        } else {
          overlapHours.push(
            `   ${userTime} (your time) = ${teammateTime} (teammate's time) - outside working hours`
          );
        }
      }

      result.push(...overlapHours);
      result.push(``);

      const goodOverlapHours = overlapHours.filter((h) =>
        h.startsWith("✅")
      ).length;

      if (goodOverlapHours > 0) {
        result.push(
          `📊 You have ${goodOverlapHours} overlapping working hours.`
        );
        result.push(
          `This is a good window for real-time collaboration and meetings.`
        );
      } else {
        result.push(
          `⚠️ No overlapping working hours found. Consider async communication.`
        );
      }

      return result;
    } catch {
      return "Invalid input format. Please provide valid time zone data.";
    }
  },
};
