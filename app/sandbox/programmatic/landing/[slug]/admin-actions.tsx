"use client";

import { useActionState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { regenerateLandingContentAction } from "./regenerate-action";
import Link from "next/link";

interface AdminActionsProps {
  slug: string;
}

export function AdminActions({ slug }: AdminActionsProps) {
  const router = useRouter();
  const [state, formAction, isPending] = useActionState(
    async (_prevState: { success: boolean; error?: string } | null) => {
      return await regenerateLandingContentAction(slug);
    },
    null
  );

  // Refresh page on successful regeneration
  useEffect(() => {
    if (state?.success) {
      router.refresh();
    }
  }, [state?.success, router]);

  return (
    <section className="mb-8 pt-8 border-t">
      <div className="mb-4">
        <h2 className="text-2xl font-semibold mb-2">Admin Actions</h2>
        <p className="text-sm text-muted-foreground">
          Manual content regeneration controls
        </p>
      </div>

      <div className="flex flex-wrap gap-3">
        {/* Regenerate Button */}
        <form action={formAction}>
          <button
            type="submit"
            disabled={isPending}
            className="inline-flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 text-sm font-medium disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isPending ? "Regenerating..." : "Regenerate (AI)"}
          </button>
        </form>

        {/* Open Content Debug Button */}
        <Link
          href={`/sandbox/programmatic/landing/test-content/${slug}`}
          className="inline-flex items-center px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 text-sm font-medium"
        >
          Open Content Debug
        </Link>
      </div>

      {/* Success/Error Messages */}
      {state && (
        <div className="mt-4">
          {state.success ? (
            <p className="text-sm text-green-600">
              Content regenerated successfully!
            </p>
          ) : (
            <p className="text-sm text-red-600">
              Error: {state.error || "Failed to regenerate content"}
            </p>
          )}
        </div>
      )}
    </section>
  );
}

