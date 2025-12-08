import { NextResponse } from "next/server";
import { generateRoleSlots } from "@/lib/programmatic/slots/generate-role-slots";
import { saveRoleSlotsToDB } from "@/lib/programmatic/slots/persistence";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const slug = searchParams.get("slug");

  if (!slug) {
    return NextResponse.json({ error: "Missing slug" }, { status: 400 });
  }

  console.log("[ONE_PREWARM] Start:", slug);

  const slots = await generateRoleSlots(slug);
  console.log("[ONE_PREWARM] Slots ready:", slug);

  await saveRoleSlotsToDB(slug, slots);

  console.log("[ONE_PREWARM] Saved:", slug);

  return NextResponse.json({
    ok: true,
    slug,
  });
}
