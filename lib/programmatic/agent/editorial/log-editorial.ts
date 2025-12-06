import { supabaseAdmin } from "@/lib/supabase/admin";

export async function logEditorialEntry(entry: {
  slug: string;
  before: string;
  after: string;
  score: number;
  reasons: string[];
  safety_ok: boolean;
}) {
  try {
    await supabaseAdmin.from("editorial_queue").insert({
      slug: entry.slug,
      before_content: entry.before,
      after_content: entry.after,
      score: entry.score,
      reasons: entry.reasons,
      safety_ok: entry.safety_ok,
    });
  } catch (err) {
    console.error("[EditorialQueue ERROR]", err);
  }
}
