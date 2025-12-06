import { supabaseAdmin } from "@/lib/supabase/admin";

type EditorialRow = {
  id: string;
  slug: string;
  before_content: string | null;
  after_content: string | null;
  score: number | null;
  reasons: string[] | null;
  safety_ok: boolean | null;
  created_at: string;
};

export default async function EditorialDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  // ✅ Next 15: params is a Promise, must be awaited
  const { id } = await params;

  const { data, error } = await supabaseAdmin
    .from("editorial_queue")
    .select("*")
    .eq("id", id)
    .maybeSingle<EditorialRow>();

  if (error) {
    console.error("[EditorialDetail] error", error);
  }

  if (!data) {
    return (
      <div className="px-6 py-10">
        <div className="mx-auto w-full max-w-4xl">
          <h1 className="text-2xl font-bold mb-4">Editorial Detail</h1>
          <p>Item not found</p>
        </div>
      </div>
    );
  }

  return (
    <div className="px-6 py-10">
      <div className="mx-auto w-full max-w-4xl space-y-6">
        <div>
          <h1 className="text-2xl font-bold mb-2">Editorial Detail</h1>
          <p className="text-sm opacity-70">
            {new Date(data.created_at).toLocaleString()}
          </p>
        </div>

        <div className="space-y-2 text-sm">
          <div>
            <b>Slug:</b> {data.slug}
          </div>
          <div>
            <b>Score:</b> {data.score ?? 0}
          </div>
          <div>
            <b>Safety OK:</b> {data.safety_ok ? "YES" : "NO"}
          </div>
          <div>
            <b>Reasons:</b>{" "}
            {data.reasons && data.reasons.length > 0
              ? data.reasons.join(", ")
              : "—"}
          </div>
        </div>

        <div className="space-y-4">
          <div>
            <h2 className="text-lg font-semibold mb-2">Before</h2>
            <pre className="whitespace-pre-wrap bg-muted p-4 rounded text-sm">
              {data.before_content}
            </pre>
          </div>

          <div>
            <h2 className="text-lg font-semibold mb-2">After</h2>
            <pre className="whitespace-pre-wrap bg-muted p-4 rounded text-sm">
              {data.after_content}
            </pre>
          </div>
        </div>
      </div>
    </div>
  );
}
