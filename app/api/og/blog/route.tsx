import { ImageResponse } from "next/og";

/**
 * Dynamic OG Image Generator for Blog Articles
 * 
 * Generates a 1200x630 Open Graph image for blog posts with:
 * - WorkAnywhere.pro favicon on the left
 * - Article title and tagline on the right
 * 
 * Query Parameters:
 * - title: Article title (required, defaults to "Remote Work Insights")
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
  return text.length > maxLength ? text.slice(0, maxLength - 3) + "..." : text;
}

function createFallbackImage(): ImageResponse {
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
          backgroundColor: "#020617",
          color: "#e5e7eb",
          padding: "64px",
        }}
      >
        <div
          style={{
            fontSize: 48,
            fontWeight: "bold",
            marginBottom: 16,
            textAlign: "center",
          }}
        >
          WorkAnywhere.pro
        </div>
        <div style={{ fontSize: 32, textAlign: "center", opacity: 0.8 }}>
          Remote Work Insights
        </div>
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
      searchParams.get("title")?.trim() || "Remote Work Insights",
      60
    );

    // Get favicon URL from local path (no external fetch)
    const siteUrl =
      process.env.NEXT_PUBLIC_SITE_URL || "https://www.workanywhere.pro";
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

          {/* Right side: Article Title + Tagline */}
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              justifyContent: "center",
              flex: 1,
              gap: "24px",
            }}
          >
            {/* Article Title */}
            <div
              style={{
                fontSize: 48,
                fontWeight: "bold",
                color: "#e5e7eb",
                lineHeight: 1.2,
                display: "flex",
                flexWrap: "wrap",
              }}
            >
              {title}
            </div>

            {/* Tagline */}
            <div
              style={{
                fontSize: 28,
                color: "#9ca3af",
                lineHeight: 1.4,
              }}
            >
              Remote Work Insights & Career Tips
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
    console.error("[OG BLOG] Failed to render OG image", error);

    // Fallback: simple text-only layout that's guaranteed to work
    try {
      return createFallbackImage();
    } catch (fallbackError) {
      // If even fallback fails (shouldn't happen), log and return minimal response
      console.error("[OG BLOG] Fallback image also failed", fallbackError);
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

