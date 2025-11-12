import { ImageResponse } from "next/og";

/**
 * Dynamic OG Image Generator for Job Pages
 * 
 * Generates a 1200x630 Open Graph image for job listings with:
 * - Company logo (if available) on the left
 * - Job title and company name on the right
 * 
 * Query Parameters:
 * - title: Job title (required, defaults to "Remote Job")
 * - company: Company name (required, defaults to "WorkAnywhere.pro")
 * - logo: Company logo URL (optional)
 * 
 * Fallback behavior:
 * - If logo is missing or empty, only text is rendered
 * - If title/company are missing, defaults are used
 */
export const runtime = "edge";

/**
 * Normalize logo URL to ensure it's absolute
 * Handles relative URLs and ensures HTTPS
 */
function normalizeLogoUrl(url: string): string {
  if (!url || url.trim().length === 0) {
    return "";
  }

  const trimmed = url.trim();

  // If already absolute URL, ensure HTTPS
  if (trimmed.startsWith("http://") || trimmed.startsWith("https://")) {
    return trimmed.replace(/^http:\/\//, "https://");
  }

  // If relative URL starting with /, make it absolute (assume same origin)
  if (trimmed.startsWith("/")) {
    // For Supabase storage URLs or relative paths, we'll return as-is
    // The ImageResponse should handle them if they're accessible
    return trimmed;
  }

  // Otherwise, assume it's a full URL without protocol
  return `https://${trimmed}`;
}

/**
 * Truncate text to fit within a maximum length
 */
function truncateText(text: string, maxLength: number): string {
  if (text.length <= maxLength) return text;
  return text.slice(0, maxLength - 3) + "...";
}

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);

    // Extract query parameters with safe defaults
    const title = searchParams.get("title")?.trim() || "Remote Job";
    const company = searchParams.get("company")?.trim() || "WorkAnywhere.pro";
    const logo = searchParams.get("logo")?.trim() || null;

    // Normalize and validate logo URL
    const logoUrl = logo && logo.length > 0 ? normalizeLogoUrl(logo) : null;

    // Truncate title to prevent overflow (max ~60 chars for 56px font)
    const truncatedTitle = truncateText(title, 60);

    return new ImageResponse(
      (
        <div
          style={{
            height: "100%",
            width: "100%",
            display: "flex",
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "center",
            backgroundColor: "#0f172a", // slate-900 background
            padding: "80px",
            gap: "60px",
          }}
        >
          {/* Left side: Company Logo */}
          {logoUrl && (
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                width: "160px",
                height: "160px",
                borderRadius: "16px",
                backgroundColor: "#ffffff",
                padding: "16px",
                flexShrink: 0,
              }}
            >
              <img
                src={logoUrl}
                alt={company}
                width={128}
                height={128}
                style={{
                  objectFit: "contain",
                  width: "100%",
                  height: "100%",
                }}
              />
            </div>
          )}

          {/* Right side: Job Title + Company Name */}
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              justifyContent: "center",
              flex: 1,
              gap: "16px",
            }}
          >
            {/* Job Title */}
            <div
              style={{
                fontSize: "56px",
                fontWeight: 700,
                lineHeight: "1.2",
                color: "#ffffff",
                fontFamily: "system-ui, -apple-system, sans-serif",
                wordBreak: "break-word",
                maxWidth: "100%",
              }}
            >
              {truncatedTitle}
            </div>

            {/* Company Name */}
            <div
              style={{
                fontSize: "32px",
                fontWeight: 500,
                lineHeight: "1.4",
                color: "#94a3b8", // slate-400
                fontFamily: "system-ui, -apple-system, sans-serif",
                overflow: "hidden",
                textOverflow: "ellipsis",
                whiteSpace: "nowrap",
              }}
            >
              {truncateText(company, 40)}
            </div>
          </div>
        </div>
      ),
      {
        width: 1200,
        height: 630,
      }
    );
  } catch (error) {
    console.error("Error generating OG image:", error);
    
    // Return a fallback image on error
    return new ImageResponse(
      (
        <div
          style={{
            height: "100%",
            width: "100%",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            backgroundColor: "#0f172a",
            color: "#ffffff",
            fontSize: "32px",
            fontFamily: "system-ui, -apple-system, sans-serif",
          }}
        >
          <div>WorkAnywhere.pro</div>
        </div>
      ),
      {
        width: 1200,
        height: 630,
      }
    );
  }
}

