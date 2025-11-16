"use client";

import { useActionState } from "react";

interface AdminLoginFormProps {
  loginAction: (formData: FormData) => Promise<void>;
}

export default function AdminLoginForm({ loginAction }: AdminLoginFormProps) {
  const [error, formAction, isPending] = useActionState(
    async (_prevState: string | null, formData: FormData) => {
      try {
        await loginAction(formData);
        return null;
      } catch (err) {
        if (err instanceof Error && err.message === "Invalid admin password") {
          return err.message;
        }
        // Re-throw redirect errors
        throw err;
      }
    },
    null
  );

  return (
    <form action={formAction} className="space-y-4">
      {error && (
        <div className="p-3 rounded bg-red-900/50 border border-red-700 text-red-200 text-sm">
          {error}
        </div>
      )}

      <input
        type="password"
        name="password"
        placeholder="Admin password"
        className="w-full px-3 py-2 rounded bg-neutral-800 border border-neutral-700"
        required
        disabled={isPending}
      />

      <button
        type="submit"
        className="w-full py-2 rounded bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50"
        disabled={isPending}
      >
        {isPending ? "Logging in..." : "Login"}
      </button>
    </form>
  );
}
