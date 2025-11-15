// lib/utils/html.ts
// Utility for decoding HTML entities in strings

/**
 * Decode common HTML entities in a string
 * Handles: &amp; &quot; &#39; &lt; &gt; &nbsp;
 *
 * Example: "100 Raymond James &amp; Associates, Inc." → "100 Raymond James & Associates, Inc."
 */
export function decodeHtmlEntities(value: string | null | undefined): string {
  if (!value) return '';

  return value
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&apos;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&nbsp;/g, ' ');
}
