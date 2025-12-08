import { NextResponse } from "next/server";
import { prewarmAllRoles } from "@/lib/programmatic/slots/prewarm";

export async function GET() {
  try {
    console.log("[PREWARM_API] Starting prewarmAllRoles...");
    await prewarmAllRoles();
    console.log("[PREWARM_API] Done prewarmAllRoles.");

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("[PREWARM_API] Error:", err);
    return NextResponse.json(
      { ok: false, error: (err as Error).message },
      { status: 500 }
    );
  }
}