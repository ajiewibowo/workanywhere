"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

interface RegenButtonProps {
  slug: string;
}

export function RegenButton({ slug }: RegenButtonProps) {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);

  async function handleRegenerate() {
    setIsLoading(true);
    try {
      const response = await fetch(
        `/sandbox/programmatic/landing/api/regenerate/${slug}`,
        {
          method: "POST",
        }
      );

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || "Failed to regenerate");
      }

      // Refresh the page after success
      router.refresh();
    } catch (error) {
      console.error("[RegenButton] Error:", error);
      alert(error instanceof Error ? error.message : "Failed to regenerate");
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <button
      onClick={handleRegenerate}
      disabled={isLoading}
      className="inline-flex items-center justify-center w-6 h-6 rounded hover:bg-muted disabled:opacity-50 disabled:cursor-not-allowed"
      title="Regenerate content"
    >
      <span className="text-sm">{isLoading ? "…" : "↻"}</span>
    </button>
  );
}

