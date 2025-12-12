import { NextResponse } from "next/server";
import { generateKeywordsForRole } from "@/lib/programmatic/keyword-generator/generateKeywordsForRole";
import { saveKeywords } from "@/lib/programmatic/keyword-generator/saveKeywords";

export async function GET(
  req: Request,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;

  // slug di sini canonical role slug, contoh: "software-engineer"
  const keywords = generateKeywordsForRole(slug);

  // Optional: simpan debug file lokal (tidak wajib di prod)
  try {
    saveKeywords(slug, keywords);
  } catch (err) {
    console.warn("[KEYWORD_DEBUG] Failed to save keywords file", err);
  }

  console.log("[KEYWORD_DEBUG]", slug, { count: keywords.length });

  return NextResponse.json({
    roleSlug: slug,
    count: keywords.length,
    keywords,
    note:
      "Sandbox endpoint for Phase 36 – Keyword Slot Engine v1. Not for production routing.",
  });
}
