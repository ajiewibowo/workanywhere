"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { runDraftBatchAction } from "./run-batch-actions";

export function BatchDraftButton({ limit = 10 }: { limit?: number }) {
  const [busy, setBusy] = useState(false);
  const router = useRouter();

  async function handleClick(e: React.MouseEvent<HTMLButtonElement>) {
    e.preventDefault();
    const isForce = e.altKey || e.metaKey || e.ctrlKey; // support more modifiers
    toast.info(`Running batch draft${isForce ? " (force)" : ""}…`);
    setBusy(true);

    try {
      const result = await runDraftBatchAction({
        limit,
        mode: "generate",
        force: isForce,
      });

      toast.success(
        `Processed ${result?.processed ?? 0} drafts. Cost $${(result?.totals?.cost_usd ?? 0).toFixed(4)}`
      );
      router.refresh();
    } catch (err) {
      console.error(err);
      toast.error("Batch draft failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <button
        onClick={handleClick}
        disabled={busy}
        className="rounded-md bg-emerald-600 px-3 py-2 text-sm disabled:opacity-50"
      >
        {busy ? "Running…" : `Run Batch Draft (limit ${limit})`}
      </button>
      <p className="text-sm text-muted-foreground mt-2">
        💡 Hold <kbd className="px-1.5 py-0.5 text-xs font-semibold rounded bg-muted border border-border">Alt</kbd> (or <kbd className="px-1.5 py-0.5 text-xs font-semibold rounded bg-muted border border-border">Option</kbd>) to force regenerate all drafts.
      </p>
    </div>
  );
}

