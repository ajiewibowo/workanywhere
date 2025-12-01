/**
 * Bulk Generation API Route (AI Content Engine v2 - Step 7)
 * 
 * API endpoint for triggering bulk AI content generation.
 * Can be called via GET (manual testing) or POST (worker/cron).
 * Protected by PROGRAMMATIC_LANDING_BULK_SECRET environment variable.
 */

import { NextRequest, NextResponse } from "next/server";
import {
  runBulkGeneration,
  type BatchStrategy,
} from "@/lib/programmatic/landing/content-batch";

const BULK_SECRET = process.env.PROGRAMMATIC_LANDING_BULK_SECRET;

function isAuthorized(req: NextRequest): boolean {
  if (!BULK_SECRET) return true; // if no secret set, allow for local dev
  const header = req.headers.get("x-programmatic-bulk-secret");
  const query = req.nextUrl.searchParams.get("secret");
  return header === BULK_SECRET || query === BULK_SECRET;
}

function parseStrategy(value: string | null): BatchStrategy {
  if (value === "upgrade-low-tier") return "upgrade-low-tier";
  return "fill-missing";
}

export async function GET(req: NextRequest) {
  if (!isAuthorized(req)) {
    return NextResponse.json(
      { ok: false, error: "unauthorized" },
      { status: 401 }
    );
  }

  const strategy = parseStrategy(req.nextUrl.searchParams.get("strategy"));
  const limit = Number(req.nextUrl.searchParams.get("limit") ?? "3") || 3;

  const result = await runBulkGeneration({ strategy, limit });

  return NextResponse.json({ ok: true, mode: "GET", result });
}

export async function POST(req: NextRequest) {
  if (!isAuthorized(req)) {
    return NextResponse.json(
      { ok: false, error: "unauthorized" },
      { status: 401 }
    );
  }

  const url = req.nextUrl;
  const strategy = parseStrategy(url.searchParams.get("strategy"));
  const limit = Number(url.searchParams.get("limit") ?? "3") || 3;

  const result = await runBulkGeneration({ strategy, limit });

  return NextResponse.json({ ok: true, mode: "POST", result });
}

