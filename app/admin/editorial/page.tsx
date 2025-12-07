import { supabaseAdmin } from "@/lib/supabase/admin";
import { isAdmin } from "@/lib/auth/isAdmin";
import { redirect } from "next/navigation";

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

export default async function EditorialListPage() {
  if (!(await isAdmin())) redirect("/admin/login");
  const { data } = await supabaseAdmin
    .from("editorial_queue")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(50) as { data: EditorialRow[] | null };

  return (
    <div className="px-6 py-10">
      <div className="mx-auto w-full max-w-5xl space-y-6">
        <h1 className="text-2xl font-bold">Editorial Queue</h1>

        <div className="space-y-4">
          {data?.map((item) => {
            // Extract evaluator score from reasons[]
            const evalReason = item.reasons?.find((r: string) =>
              r.startsWith("EvalOverall=")
            );
            const score = evalReason
              ? parseFloat(evalReason.split("=")[1])
              : null;

            // Gradient badge + band label
            let badgeClass =
              "bg-gradient-to-r from-gray-600 to-gray-700 text-white";
            let bandLabel = "No score";

            if (score !== null) {
              if (score >= 8) {
                badgeClass =
                  "bg-gradient-to-r from-emerald-500 to-lime-400 text-black";
                bandLabel = "Excellent quality";
              } else if (score >= 6) {
                badgeClass =
                  "bg-gradient-to-r from-amber-400 via-yellow-400 to-orange-400 text-black";
                bandLabel = "Good but review";
              } else {
                badgeClass =
                  "bg-gradient-to-r from-red-600 via-rose-600 to-orange-600 text-white";
                bandLabel = "Needs attention";
              }
            }

            return (
              <a
                key={item.id}
                href={`/admin/editorial/${item.id}`}
                className="block border p-4 rounded hover:bg-muted"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <div className="font-semibold">{item.slug}</div>
                    <div className="text-sm opacity-70">
                      Score: {item.score ?? 0} — {item.safety_ok ? "PASS" : "BLOCK"}
                    </div>
                    <div className="text-xs opacity-60">
                      {new Date(item.created_at).toLocaleString()}
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    {/* Evaluator Badge */}
                    {score !== null && (
                      <span
                        className={`px-3 py-1 text-sm font-semibold rounded-full shadow-sm ${badgeClass}`}
                        title={`Evaluator score ${score.toFixed(
                          2
                        )} — ${bandLabel}`}
                      >
                        Eval {score.toFixed(2)}
                      </span>
                    )}

                    {/* Policy Badge */}
                    {(() => {
                      const hasPolicyFail = item.reasons?.some((r: string) =>
                        r.startsWith("QUALITY_FAIL")
                      );
                      const policyLabel = hasPolicyFail ? "FAIL" : "PASS";

                      let policyBadgeClass =
                        "bg-gradient-to-r from-gray-600 to-gray-700 text-white";

                      if (hasPolicyFail) {
                        policyBadgeClass =
                          "bg-gradient-to-r from-red-600 via-rose-600 to-orange-600 text-white";
                      } else {
                        policyBadgeClass =
                          "bg-gradient-to-r from-emerald-500 to-lime-400 text-black";
                      }

                      return (
                        <span
                          className={`px-3 py-1 text-sm font-semibold rounded-full shadow-sm ${policyBadgeClass}`}
                          title={`Quality Policy: ${policyLabel}`}
                        >
                          Policy {policyLabel}
                        </span>
                      );
                    })()}
                  </div>
                </div>
              </a>
            );
          })}
        </div>
      </div>
    </div>
  );
}
