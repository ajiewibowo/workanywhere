import { NextResponse } from "next/server";
import { isAdmin } from "@/lib/auth/isAdmin";
import { getSupabaseAdmin } from "@/lib/supabase-client";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export interface CronLog {
  id: string;
  cron_name: string;
  status: string;
  payload: Record<string, any> | null;
  duration_ms: number | null;
  created_at: string;
}

export async function GET(request: Request) {
  try {
    // Admin authentication check
    if (!(await isAdmin())) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const range = searchParams.get("range") || "24h";
    const cronName = searchParams.get("cron_name");
    const limitParam = searchParams.get("limit") || "1000";

    // Validate range
    if (!["24h", "7d", "30d"].includes(range)) {
      return NextResponse.json(
        { error: 'Invalid range. Must be "24h", "7d", or "30d"' },
        { status: 400 }
      );
    }

    // Parse limit
    const limit = Number.isNaN(Number(limitParam)) ? 1000 : Number(limitParam);

    // Calculate date range using Node.js Date API
    const durationMap: Record<string, number> = {
      "24h": 24 * 60 * 60 * 1000,           // 24 hours in milliseconds
      "7d": 7 * 24 * 60 * 60 * 1000,        // 7 days in milliseconds
      "30d": 30 * 24 * 60 * 60 * 1000,      // 30 days in milliseconds
    };

    const durationMs = durationMap[range];
    const sinceDate = new Date(Date.now() - durationMs);
    const sinceISO = sinceDate.toISOString();

    // Build query
    const supabase = getSupabaseAdmin();

    let query = supabase
      .from("cron_logs")
      .select("*")
      .gte("created_at", sinceISO)
      .order("created_at", { ascending: false })
      .limit(limit);

    // Apply cron_name filter if provided
    if (cronName && cronName.trim()) {
      query = query.eq("cron_name", cronName.trim());
    }

    const { data, error } = await query;

    if (error) {
      console.error("Supabase error fetching cron_logs:", error);
      return NextResponse.json(
        { error: "Failed to fetch cron logs", details: error.message },
        { status: 500 }
      );
    }

    return NextResponse.json({ logs: data || [] });
  } catch (err) {
    console.error("Unexpected error in cron-logs API:", err);
    return NextResponse.json(
      { error: "Unexpected error", details: err instanceof Error ? err.message : String(err) },
      { status: 500 }
    );
  }
}
