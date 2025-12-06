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

export default async function EditorialDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  if (!(await isAdmin())) redirect("/admin/login");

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

  // Extract evaluator score & reasons
  const evalReason = data.reasons?.find((r) => r.startsWith("EvalOverall="));
  const evalScore = evalReason ? parseFloat(evalReason.split("=")[1]) : null;

  // Extract evaluator text reasons (exclude safety ones)
  const evalTextReasons =
    data.reasons?.filter(
      (r) =>
        !r.startsWith("BLOCK") &&
        !r.startsWith("PASS") &&
        !r.startsWith("repetition") &&
        !r.startsWith("EvalOverall=")
    ) ?? [];

  let badgeClass = "bg-gradient-to-r from-gray-600 to-gray-700 text-white";
  let bandLabel = "No score";

  if (evalScore !== null) {
    if (evalScore >= 8) {
      badgeClass =
        "bg-gradient-to-r from-emerald-500 to-lime-400 text-black";
      bandLabel = "Excellent quality";
    } else if (evalScore >= 6) {
      badgeClass =
        "bg-gradient-to-r from-amber-400 via-yellow-400 to-orange-400 text-black";
      bandLabel = "Good but review";
    } else {
      badgeClass =
        "bg-gradient-to-r from-red-600 via-rose-600 to-orange-600 text-white";
      bandLabel = "Needs attention";
    }
  }

  // Policy status logic
  const hasPolicyFail = data.reasons?.some((r) =>
    r.startsWith("QUALITY_FAIL")
  );

  let policyBadgeClass =
    "px-3 py-1 text-sm font-semibold rounded-full shadow-sm";

  if (hasPolicyFail) {
    policyBadgeClass +=
      " bg-gradient-to-r from-red-600 via-rose-600 to-orange-600 text-white";
  } else {
    policyBadgeClass +=
      " bg-gradient-to-r from-emerald-500 to-lime-400 text-black";
  }

  const policyLabel = hasPolicyFail ? "FAIL" : "PASS";

  return (
    <div className="px-6 py-10">
      <div className="mx-auto w-full max-w-4xl space-y-6">
        <div>
          <h1 className="text-2xl font-bold mb-2">Editorial Detail</h1>
          <p className="text-sm opacity-70">
            {new Date(data.created_at).toLocaleString()}
          </p>
        </div>

        {/* Evaluator Quality Block */}
        <div className="border border-gray-700 bg-[#0f0f0f] p-4 rounded-lg space-y-4">
          <h2 className="text-xl font-semibold">Evaluator Quality</h2>

          {evalScore !== null ? (
            <div className="flex items-center gap-3">
              <span
                className={`px-3 py-1 text-sm font-semibold rounded-full shadow-sm ${badgeClass}`}
                title={`Evaluator score ${evalScore.toFixed(
                  2
                )} — ${bandLabel}`}
              >
                Eval Score {evalScore.toFixed(2)}
              </span>
            </div>
          ) : (
            <div className="text-gray-300 text-sm">No evaluator score found.</div>
          )}

          {evalTextReasons.length > 0 && (
            <ul className="ml-1 text-sm text-gray-200 leading-relaxed space-y-2">
              {evalTextReasons.map((r, i) => {
                const reason = r.trim();

                let icon = "•";
                if (/semantic|meaning/i.test(reason)) icon = "🧠";
                else if (/factual|hallucination|inaccurac/i.test(reason))
                  icon = "✅";
                else if (/structure|headings|lists|layout/i.test(reason))
                  icon = "🏗️";
                else if (/readability|clarity|cohesion/i.test(reason))
                  icon = "✨";

                return (
                  <li key={i} className="flex gap-2 text-gray-200">
                    <span className="mt-0.5 text-base">{icon}</span>
                    <span>{reason}</span>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {/* Quality Policy Block */}
        <div className="border border-gray-700 bg-[#0f0f0f] p-4 rounded-lg space-y-3">
          <h2 className="text-xl font-semibold">Quality Policy</h2>

          <div className="flex items-center gap-3">
            <span className={policyBadgeClass}>Policy {policyLabel}</span>
          </div>

          {hasPolicyFail && (
            <ul className="ml-1 text-sm text-red-300 leading-relaxed space-y-2">
              {data.reasons
                ?.filter((r) => r.startsWith("QUALITY_FAIL"))
                .map((r, i) => (
                  <li key={i}>❌ {r.replace("QUALITY_FAIL:", "").trim()}</li>
                ))}
            </ul>
          )}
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
