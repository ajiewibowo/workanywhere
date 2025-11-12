"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { publishArticle } from "./publish-action";

interface PublishButtonProps {
  slug: string;
  secret: string;
}

export function PublishButton({ slug, secret }: PublishButtonProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  const handlePublish = async () => {
    if (!confirm("Are you sure you want to publish this article?")) {
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const result = await publishArticle(slug, secret);

      if (!result.ok) {
        throw new Error(result.error || "Failed to publish article");
      }

      // Redirect to published article
      router.push(`/blog/${slug}`);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "An error occurred");
      setLoading(false);
    }
  };

  return (
    <div>
      <button
        onClick={handlePublish}
        disabled={loading}
        className="rounded-md bg-green-600 px-4 py-2 font-medium text-white hover:bg-green-700 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {loading ? "Publishing..." : "Publish Now"}
      </button>
      {error && (
        <p className="mt-2 text-sm text-red-600 dark:text-red-400">{error}</p>
      )}
    </div>
  );
}

