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
 * - If logo is missing or invalid, only text is rendered
 * - If title/company are missing, defaults are used
 * - On any error, returns a simple fallback image (text only, no logo)
 */
export const runtime = "edge";

/**
 * Validate and normalize logo URL
 * Returns null if URL is invalid, too long, or unsafe
 */
function validateAndNormalizeLogoUrl(url: string | null): string | null {
  if (!url || typeof url !== "string") {
    return null;
  }

  const trimmed = url.trim();

  // Reject empty strings
  if (trimmed.length === 0) {
    return null;
  }

  // Limit length to prevent abuse (max 500 chars)
  if (trimmed.length > 500) {
    return null;
  }

  // Basic URL validation: must start with http://, https://, or /
  const isValidFormat =
    trimmed.startsWith("http://") ||
    trimmed.startsWith("https://") ||
    trimmed.startsWith("/");

  if (!isValidFormat) {
    return null;
  }

  // Normalize: ensure HTTPS for http:// URLs
  if (trimmed.startsWith("http://")) {
    return trimmed.replace(/^http:\/\//, "https://");
  }

  // Return as-is for https:// and relative URLs
  return trimmed;
}

/**
 * Truncate text to fit within a maximum length
 */
function truncateText(text: string, maxLength: number): string {
  if (!text || typeof text !== "string") {
    return "";
  }
  if (text.length <= maxLength) return text;
  return text.slice(0, maxLength - 3) + "...";
}

/**
 * Safe fallback image generator
 * Always returns a valid PNG image with minimal risk of errors
 * Used when main layout fails or logo causes issues
 */
function createFallbackImage(): ImageResponse {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: "#020617",
          color: "#e5e7eb",
          fontSize: 42,
          fontWeight: 600,
          fontFamily:
            "system-ui, -apple-system, BlinkMacSystemFont, 'Inter', sans-serif",
          padding: "80px",
          textAlign: "center",
        }}
      >
        WorkAnywhere.pro — Remote Jobs
      </div>
    ),
    { width: 1200, height: 630 }
  );
}

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);

    // Extract and sanitize query parameters with safe defaults
    const title = truncateText(
      searchParams.get("title")?.trim() || "Remote Job",
      60
    );
    const company = truncateText(
      searchParams.get("company")?.trim() || "WorkAnywhere.pro",
      40
    );
    const logoParam = searchParams.get("logo");

    // Validate logo URL defensively
    // If invalid, treat as null (will render without logo)
    const logoUrl = validateAndNormalizeLogoUrl(logoParam);

    // Main layout: try to render with logo if available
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
          {/* Left side: Company Logo (only if valid URL) */}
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
              {/* eslint-disable-next-line @next/next/no-img-element */}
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
              {title}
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
              {company}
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
    // Log error for debugging but always return a valid image
    console.error("[OG JOB] Failed to render OG image", error);

    // Fallback: simple text-only layout that's guaranteed to work
    // This ensures we always return a valid PNG, even if main layout fails
    // (e.g., due to logo fetch issues, invalid input, or ImageResponse errors)
    try {
      return createFallbackImage();
    } catch (fallbackError) {
      // If even fallback fails (shouldn't happen), log and return minimal response
      console.error("[OG JOB] Fallback image also failed", fallbackError);
      // Last resort: return the simplest possible image
      return new ImageResponse(
        (
          <div
            style={{
              width: "100%",
              height: "100%",
              backgroundColor: "#020617",
              color: "#e5e7eb",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: 36,
              fontFamily: "system-ui",
            }}
          >
            WorkAnywhere.pro
          </div>
        ),
        { width: 1200, height: 630 }
      );
    }
  }
}
