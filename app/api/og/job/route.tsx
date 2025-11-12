import { ImageResponse } from "next/og";

/**
 * Dynamic OG Image Generator for Job Pages
 * 
 * Generates a 1200x630 Open Graph image for job listings with:
 * - WorkAnywhere.pro favicon on the left
 * - Job title, company name, and tagline on the right
 * 
 * Query Parameters:
 * - title: Job title (required, defaults to "Remote Job")
 * - company: Company name (required, defaults to "WorkAnywhere.pro")
 * - logo: Ignored (kept for backward compatibility)
 * 
 * Fallback behavior:
 * - If title/company are missing, defaults are used
 * - On any error, returns a simple fallback image (text only, no favicon)
 * 
 * Runtime: Node.js (not Edge) for better compatibility with Facebook Sharing Debugger
 */
export const runtime = "nodejs";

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
 * Safe fallback image generator (text-only, no favicon)
 * Always returns a valid PNG image with minimal risk of errors
 * Used when main layout fails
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

    // Get favicon URL from local path (no external fetch)
    const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://www.workanywhere.pro";
    const favicon = new URL("/favicon.svg", siteUrl).toString();

    // Main layout: favicon on left, text on right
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
            backgroundColor: "#020617",
            padding: "96px 128px",
            gap: "64px",
          }}
        >
          {/* Left side: WorkAnywhere.pro Favicon */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              width: "220px",
              height: "220px",
              borderRadius: "16px",
              flexShrink: 0,
            }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={favicon}
              alt="WorkAnywhere.pro"
              width={220}
              height={220}
              style={{
                objectFit: "contain",
                width: "100%",
                height: "100%",
              }}
            />
          </div>

          {/* Right side: Job Title + Company Name + Tagline */}
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              justifyContent: "center",
              flex: 1,
            }}
          >
            {/* Job Title */}
            <div
              style={{
                fontSize: "72px",
                fontWeight: 700,
                lineHeight: "1.2",
                color: "#f9fafb",
                textShadow: "0 2px 4px rgba(0,0,0,0.4)",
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
                fontSize: "40px",
                fontWeight: 400,
                lineHeight: "1.4",
                color: "#9ca3af",
                fontFamily: "system-ui, -apple-system, sans-serif",
                overflow: "hidden",
                textOverflow: "ellipsis",
                whiteSpace: "nowrap",
                marginTop: "8px",
              }}
            >
              {company}
            </div>

            {/* Tagline */}
            <div
              style={{
                fontSize: "30px",
                fontWeight: 400,
                lineHeight: "1.4",
                color: "#6b7280",
                fontFamily: "system-ui, -apple-system, sans-serif",
                marginTop: "32px",
              }}
            >
              WorkAnywhere.pro — Remote Jobs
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
    // (e.g., due to favicon fetch issues, invalid input, or ImageResponse errors)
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
