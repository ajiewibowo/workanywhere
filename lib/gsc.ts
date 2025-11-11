import { google } from "googleapis";

/**
 * Google Search Console URL Inspection API helper
 * 
 * Required environment variables:
 * - GSC_SERVICE_ACCOUNT_EMAIL: Service account email
 * - GSC_SERVICE_ACCOUNT_KEY: Private key (with \n line breaks escaped)
 * - GSC_SITE_URL: Site URL (e.g. https://www.workanywhere.pro)
 */

type UrlIndexStatus =
  | "INDEXED"
  | "DISCOVERED"
  | "CRAWLED"
  | "NOT_FOUND"
  | "UNKNOWN";

export type UrlInspectionResult = {
  url: string;
  verdict: UrlIndexStatus;
  coverageState?: string;
  lastCrawlTime?: string;
  detailsRaw?: any;
};

const SCOPES = ["https://www.googleapis.com/auth/webmasters.readonly"];

function getJwtClient() {
  const clientEmail = process.env.GSC_SERVICE_ACCOUNT_EMAIL;
  const privateKey = process.env.GSC_SERVICE_ACCOUNT_KEY;
  if (!clientEmail || !privateKey) {
    throw new Error("Missing GSC service account env vars");
  }

  return new google.auth.JWT({
    email: clientEmail,
    key: privateKey.replace(/\\n/g, "\n"),
    scopes: SCOPES,
  });
}

export async function inspectUrlIndexStatus(
  url: string
): Promise<UrlInspectionResult> {
  const siteUrl = process.env.GSC_SITE_URL;
  if (!siteUrl) {
    throw new Error("GSC_SITE_URL env var is not set");
  }

  const auth = getJwtClient();
  const urlinspection = google.searchconsole({ version: "v1", auth }) as any;

  try {
    const res = await urlinspection.urlInspection.index.inspect({
      requestBody: {
        inspectionUrl: url,
        siteUrl,
      },
    });

    const result = res.data?.inspectionResult?.indexStatusResult;
    const verdictRaw = result?.verdict as string | undefined;

    let verdict: UrlIndexStatus = "UNKNOWN";
    if (verdictRaw === "PASS" || verdictRaw === "INDEXED") {
      verdict = "INDEXED";
    } else if (verdictRaw === "NEUTRAL") {
      // Often used for "Discovered - currently not indexed" or similar states.
      verdict = "DISCOVERED";
    } else if (verdictRaw === "FAIL") {
      verdict = "NOT_FOUND";
    }

    return {
      url,
      verdict,
      coverageState: result?.coverageState,
      lastCrawlTime: result?.lastCrawlTime,
      detailsRaw: result,
    };
  } catch (error: any) {
    // Fallback when the API fails; we don't want the whole cron to crash hard.
    return {
      url,
      verdict: "UNKNOWN",
      detailsRaw: { error: error?.message ?? String(error) },
    };
  }
}

