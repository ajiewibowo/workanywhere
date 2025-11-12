import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

export type ArticleDraftStatus = "draft" | "ready_for_gpt5" | "imported";

export interface ArticleDraft {
  id: string;
  slug: string;
  topic: string;
  outline: string;
  draft_md: string | null;
  word_count: number | null;
  flesch: number | null;
  created_at: string;
  status: ArticleDraftStatus;
  note: string | null;
}

export async function getAllDrafts() {
  return supabase
    .from("article_drafts")
    .select("*")
    .order("created_at", { ascending: false });
}

export async function getDraftByTopic(topic: string) {
  return supabase
    .from("article_drafts")
    .select("*")
    .eq("topic", topic)
    .maybeSingle();
}

export async function getDraftBySlug(slug: string) {
  return supabase
    .from("article_drafts")
    .select("*")
    .eq("slug", slug)
    .maybeSingle();
}

export async function insertDraft(data: {
  slug: string;
  topic: string;
  outline: string;
  draft_md?: string | null;
  word_count?: number | null;
  flesch?: number | null;
  status?: ArticleDraftStatus;
  note?: string | null;
}) {
  return supabase
    .from("article_drafts")
    .insert([
      {
        slug: data.slug,
        topic: data.topic,
        outline: data.outline,
        draft_md: data.draft_md || null,
        word_count: data.word_count || null,
        flesch: data.flesch || null,
        status: data.status || "draft",
        note: data.note || null,
      },
    ])
    .select()
    .single();
}

export async function updateDraft(
  slug: string,
  updates: {
    draft_md?: string;
    word_count?: number;
    flesch?: number;
    status?: ArticleDraftStatus;
    note?: string;
  }
) {
  return supabase
    .from("article_drafts")
    .update(updates)
    .eq("slug", slug)
    .select()
    .single();
}

export async function checkTopicExists(topic: string): Promise<boolean> {
  const { data } = await supabase
    .from("article_drafts")
    .select("id")
    .eq("topic", topic)
    .limit(1);
  return (data?.length || 0) > 0;
}

export async function getTopicsWithoutDrafts(topics: string[]): Promise<string[]> {
  if (topics.length === 0) return [];
  
  const { data } = await supabase
    .from("article_drafts")
    .select("topic")
    .in("topic", topics);
  
  const existingTopics = new Set(data?.map((d) => d.topic) || []);
  return topics.filter((t) => !existingTopics.has(t));
}

