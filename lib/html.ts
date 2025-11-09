/**
 * Decode HTML entities in strings (e.g., "&amp;#8211;" -> "–")
 * Handles double-encoded entities by decoding twice.
 */
import he from "he";
import sanitizeHtml from "sanitize-html";

export function decodeHtmlEntities(str: string | null | undefined): string {
  if (!str) return "";
  
  // Decode twice to handle cases like "&amp;#8211;" where entities are double-encoded
  const once = he.decode(str);
  const twice = he.decode(once);
  
  return twice;
}

/**
 * Strip HTML tags from a string, returning plain text.
 * Useful for converting HTML descriptions to plain text for enrichment.
 */
export function stripHtml(html: string | null | undefined): string {
  if (!html) return "";
  return html.replace(/<[^>]+>/g, "").trim();
}

/**
 * Sanitize HTML job descriptions to remove unsafe/inline styles and keep only safe formatting tags.
 * This ensures job descriptions render cleanly without raw HTML code visible.
 */
export function sanitizeJobHtml(html: string | null | undefined): string {
  if (!html) return "";

  return sanitizeHtml(html, {
    allowedTags: [
      "p",
      "ul",
      "ol",
      "li",
      "strong",
      "em",
      "b",
      "i",
      "h2",
      "h3",
      "h4",
      "br",
    ],
    allowedAttributes: {},
    transformTags: {
      div: "p",
      span: "span",
      h1: "h2",
    },
  });
}

