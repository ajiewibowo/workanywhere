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

export function formatJobDate(dateString: string | null | undefined): string | null {
  if (!dateString) return null;

  const date = new Date(dateString);
  if (Number.isNaN(date.getTime())) return null;

  const now = new Date();

  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const startOfDate = new Date(date.getFullYear(), date.getMonth(), date.getDate());

  const diffMs = startOfToday.getTime() - startOfDate.getTime();
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

  // Future dates → always use absolute format
  if (diffDays < 0) {
    return date.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  }

  if (diffDays === 0) return "Today";
  if (diffDays === 1) return "Yesterday";
  if (diffDays <= 30) return `${diffDays} days ago`;

  // Older than 30 days → absolute date again
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export function formatNumber(num: number): string {
  return num.toLocaleString("en-US");
}

export function formatPercentage(num: number, decimals: number = 1): string {
  return `${(num * 100).toFixed(decimals)}%`;
}

