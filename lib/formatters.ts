export function normalizeEmploymentType(raw: any): string | null {
  if (!raw) return null;

  // If it's already a clean string, return it
  if (typeof raw === "string" && !raw.trim().startsWith("[")) {
    return raw.trim();
  }

  // If it's an array, join with commas
  if (Array.isArray(raw)) {
    return raw.map((item) => String(item).trim()).filter(Boolean).join(", ");
  }

  // If it's a string that looks like JSON array (e.g., '["Full-Time"]')
  if (typeof raw === "string" && raw.trim().startsWith("[")) {
    try {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        return parsed.map((item) => String(item).trim()).filter(Boolean).join(", ");
      }
    } catch {
      // If parsing fails, try to extract content between brackets
      const match = raw.match(/\["([^"]+)"\]/);
      if (match) {
        return match[1];
      }
      // Fallback: remove brackets and quotes
      return raw.replace(/[\[\]"]/g, "").trim();
    }
  }

  // Fallback: convert to string and clean up
  return String(raw).trim() || null;
}

