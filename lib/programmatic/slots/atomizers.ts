// lib/programmatic/slots/atomizers.ts

/**
 * Premium Skill Atomizer + Responsibility Atomizer
 * Converts raw skill & responsibility text into atomic premium bullets
 * Pure functions - no LLM usage
 */

/**
 * Atomizes a single skill text string into an array of atomic skills
 */
export function atomizeSkill(text: string): string[] {
  if (!text || typeof text !== "string") return [];

  let cleaned = text.trim();

  // Remove common prefixes
  const prefixes = [
    /^Programming Languages:\s*/i,
    /^Frameworks:\s*/i,
    /^Version Control:\s*/i,
    /^Cloud Services:\s*/i,
    /^Tools:\s*/i,
    /^Technologies:\s*/i,
    /^Skills:\s*/i,
    /^Languages:\s*/i,
    /^Platforms:\s*/i,
  ];

  for (const prefix of prefixes) {
    cleaned = cleaned.replace(prefix, "");
  }

  // Split by common delimiters
  const delimiters = [
    /,\s*/g,           // comma
    /\s+and\s+/gi,      // "and"
    /\s+or\s+/gi,       // "or"
    /\s+such as\s+/gi,  // "such as"
    /\s+like\s+/gi,     // "like"
  ];

  let items: string[] = [cleaned];

  for (const delimiter of delimiters) {
    const newItems: string[] = [];
    for (const item of items) {
      newItems.push(...item.split(delimiter));
    }
    items = newItems;
  }

  // Clean and filter
  return items
    .map(item => {
      // Remove markdown bullets
      let trimmed = item.replace(/[*\-•]+/g, "").trim();
      // Remove parentheses content (e.g., "Java (Spring Boot)" -> "Java")
      trimmed = trimmed.replace(/\s*\([^)]*\)/g, "").trim();
      // Capitalize first letter if needed
      if (trimmed.length > 0 && trimmed[0] === trimmed[0].toLowerCase()) {
        trimmed = trimmed[0].toUpperCase() + trimmed.slice(1);
      }
      return trimmed;
    })
    .filter(item => item.length >= 2) // Min 2 characters
    .filter((item, index, self) => self.indexOf(item) === index) // Remove duplicates
    .slice(0, 8); // Max 8 items
}

/**
 * Atomizes an array of skill strings
 */
export function atomizeSkillList(arr: string[]): string[] {
  if (!arr || !Array.isArray(arr)) return [];

  const atomized: string[] = [];

  for (const item of arr) {
    if (typeof item === "string") {
      atomized.push(...atomizeSkill(item));
    }
  }

  // Remove duplicates and limit to 8
  return atomized
    .filter((item, index, self) => self.indexOf(item) === index)
    .slice(0, 8);
}

/**
 * Atomizes responsibilities array into clean, concise bullets
 */
export function atomizeResponsibilities(arr: string[]): string[] {
  if (!arr || !Array.isArray(arr)) return [];

  return arr
    .map(item => {
      if (typeof item !== "string") return "";

      // Remove markdown bullets and whitespace
      let cleaned = item.replace(/[*\-•]+/g, "").trim();

      // Remove common prefixes
      const prefixes = [
        /^Responsible for:\s*/i,
        /^Duties include:\s*/i,
        /^Key responsibilities:\s*/i,
        /^Responsibilities:\s*/i,
      ];

      for (const prefix of prefixes) {
        cleaned = cleaned.replace(prefix, "");
      }

      // Take only first sentence (split by period, exclamation, question mark)
      const sentences = cleaned.split(/[.!?]+/).filter(s => s.trim().length > 0);
      const firstSentence = sentences[0]?.trim() || cleaned.trim();

      // Limit length to 120 characters
      if (firstSentence.length > 120) {
        const words = firstSentence.split(/\s+/);
        let result = "";
        for (const word of words) {
          if ((result + " " + word).length <= 120) {
            result = result ? result + " " + word : word;
          } else {
            break;
          }
        }
        return result || firstSentence.slice(0, 120);
      }

      return firstSentence;
    })
    .filter(item => item.length > 0) // No empty items
    .filter((item, index, self) => self.indexOf(item) === index) // Remove duplicates
    .slice(0, 6); // Max 6 items
}
