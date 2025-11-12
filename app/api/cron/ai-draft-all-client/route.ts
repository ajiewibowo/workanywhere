import { NextResponse } from "next/server";
import { isAuthorized } from "../_helpers";

export const runtime = "nodejs";

/**
 * Client-safe wrapper for batch draft generation
 * Uses server-side secret validation
 */
export async function POST(req: Request) {
  // Check authorization via header or body
  const authHeader = req.headers.get("Authorization");
  const body = await req.json().catch(() => ({}));
  const secret = authHeader?.replace("Bearer ", "") || body.secret;

  // Create a new request with secret in query param for isAuthorized
  const mockReq = new Request(
    `${req.url.split("?")[0]}?secret=${secret}`,
    req
  );

  if (!isAuthorized(mockReq)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const limit = body.limit || 10;
  const statusFilter = body.statusFilter || "draft";

  // Forward to actual batch endpoint
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || process.env.SITE_URL || "http://localhost:3000";
  const batchUrl = `${baseUrl}/api/cron/ai-draft-all?limit=${limit}&statusFilter=${statusFilter}&secret=${secret}`;

  try {
    const res = await fetch(batchUrl, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
      },
    });

    const data = await res.json();
    return NextResponse.json(data, { status: res.status });
  } catch (error: any) {
    return NextResponse.json(
      {
        ok: false,
        error: error.message || "Failed to run batch draft",
      },
      { status: 500 }
    );
  }
}

