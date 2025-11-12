"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { runDraftBatchAction } from "./run-batch-actions";

export function BatchDraftButton({ limit = 10 }: { limit?: number }) {
  const [isLoading, setIsLoading] = useState(false);
  const router = useRouter();

  const handleBatchDraft = async (e: React.MouseEvent<HTMLButtonElement>) => {
    const force = e.altKey; // Hold Alt/Option to force regeneration
    setIsLoading(true);
    toast.message(force ? "Running batch draft (force)…" : "Running batch draft…");

    try {
      const res = await runDraftBatchAction(limit, ["draft"], "generate", force);

      if (!res.ok) {
        toast.error(`Error: ${res.error || "Failed to run batch draft"}`);
        return;
      }

      toast.success(
        `Processed ${res.processed} drafts. Cost $${(res.totals?.cost_usd ?? 0).toFixed(4)}`
      );

      // Refresh to show updated drafts
      setTimeout(() => {
        router.refresh();
      }, 1500);
    } catch (err: any) {
      toast.error(err?.message ?? "Batch failed");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <button
      onClick={handleBatchDraft}
      disabled={isLoading}
      className="rounded-md bg-emerald-600 px-3 py-2 text-sm disabled:opacity-50"
    >
      {isLoading ? "Running…" : `Run Batch Draft (limit ${limit})`}
    </button>
  );
}

