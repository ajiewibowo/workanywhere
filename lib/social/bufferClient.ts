// lib/social/bufferClient.ts
// Buffer API client for posting to LinkedIn
// Documentation: https://buffer.com/developers/api

const BUFFER_API_BASE_URL =
  process.env.BUFFER_API_BASE_URL || "https://api.bufferapp.com/1";

// Warn on missing env vars
if (!process.env.BUFFER_ACCESS_TOKEN) {
  console.warn("[buffer] Missing BUFFER_ACCESS_TOKEN env");
}
if (!process.env.BUFFER_LINKEDIN_PROFILE_ID) {
  console.warn("[buffer] Missing BUFFER_LINKEDIN_PROFILE_ID env");
}

interface SendToBufferLinkedInParams {
  text: string;
  scheduledFor?: Date | null;
}

interface BufferCreateUpdateResponse {
  success?: boolean;
  id?: string;
  [key: string]: any;
}

/**
 * Send a post to LinkedIn via Buffer API
 * @param params - Post text and optional scheduled time
 * @returns Object with Buffer update ID
 */
export async function sendToBufferLinkedIn(
  params: SendToBufferLinkedInParams
): Promise<{ updateId: string }> {
  const accessToken = process.env.BUFFER_ACCESS_TOKEN;
  const profileId = process.env.BUFFER_LINKEDIN_PROFILE_ID;

  if (!accessToken || !profileId) {
    throw new Error(
      "BUFFER_ACCESS_TOKEN or BUFFER_LINKEDIN_PROFILE_ID not set"
    );
  }

  const body = new URLSearchParams();

  // Buffer uses profile_ids[] for multi-profile support
  body.append("profile_ids[]", profileId);
  body.append("text", params.text);

  if (params.scheduledFor) {
    // Buffer expects Unix timestamp in seconds
    // TODO: Verify this is the correct format in Buffer docs
    const unixTimestamp = Math.floor(params.scheduledFor.getTime() / 1000);
    body.append("scheduled_at", unixTimestamp.toString());
  }

  const url = `${BUFFER_API_BASE_URL}/updates/create.json?access_token=${encodeURIComponent(
    accessToken
  )}`;

  console.log(`[buffer] Sending post to LinkedIn (scheduled: ${params.scheduledFor?.toISOString() || 'immediate'})`);

  const res = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body,
  });

  if (!res.ok) {
    const text = await res.text();
    console.error("[buffer] Error response", res.status, text);
    throw new Error(
      `Buffer API error: ${res.status} ${res.statusText} – ${text}`
    );
  }

  const json = (await res.json()) as BufferCreateUpdateResponse;

  if (!json.success || !json.id) {
    console.error("[buffer] Unexpected response", json);
    throw new Error("Buffer API returned success=false or missing id");
  }

  console.log("[buffer] Created update", json.id);

  return { updateId: json.id! };
}
