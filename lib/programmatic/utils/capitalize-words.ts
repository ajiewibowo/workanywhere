// lib/programmatic/utils/capitalize-words.ts
// SAFE FILE — utility untuk capitalize words

/**
 * capitalizeWords
 * ---------------
 * Capitalizes each word in a string.
 * Example: "data analytics" → "Data Analytics"
 */
export function capitalizeWords(str: string): string {
  if (!str) return "";
  
  return str
    .split(/\s+/)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(" ");
}

