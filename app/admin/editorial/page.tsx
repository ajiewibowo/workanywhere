import { supabaseAdmin } from "@/lib/supabase/admin";

export default async function EditorialListPage() {
  const { data } = await supabaseAdmin
    .from("editorial_queue")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(50);

  return (
    <div className="px-6 py-10">
      <div className="mx-auto w-full max-w-5xl space-y-6">
        <h1 className="text-2xl font-bold">Editorial Queue</h1>

        <div className="space-y-4">
          {data?.map((item) => (
            <a
              key={item.id}
              href={`/admin/editorial/${item.id}`}
              className="block border p-4 rounded hover:bg-muted"
            >
              <div className="font-semibold">{item.slug}</div>
              <div className="text-sm opacity-70">
                Score: {item.score ?? 0} — {item.safety_ok ? "PASS" : "BLOCK"}
              </div>
              <div className="text-xs opacity-60">
                {new Date(item.created_at).toLocaleString()}
              </div>
            </a>
          ))}
        </div>
      </div>
    </div>
  );
}
