"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { buildGpt5ExpansionPrompt } from "@/lib/ai/prompts";
import { importDraftAction } from "./import-draft-action";
import { toast } from "sonner";

interface PasteDraftButtonProps {
  draftId: string;
  slug: string;
  topic: string;
  outline?: string;
  draft_md?: string | null;
}

export function PasteDraftButton({
  draftId,
  slug,
  topic,
  outline,
  draft_md,
}: PasteDraftButtonProps) {
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);
  const [content, setContent] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const handlePaste = async () => {
    try {
      const text = await navigator.clipboard.readText();
      setContent(text);
    } catch (err) {
      console.error("Failed to read clipboard:", err);
      alert("Failed to read clipboard. Please paste manually.");
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!content.trim()) {
      toast.error("Please paste content first");
      return;
    }

    setIsLoading(true);
    try {
      const res = await importDraftAction({
        draftId,
        topic,
        slug,
        markdown: content
      });

      toast.success(`Saved as article: ${res.slug}`);
      setIsOpen(false);
      setContent("");
      router.push(`/blog/preview/${res.slug}`);
      router.refresh();
    } catch (err: any) {
      toast.error(err?.message || "Failed to save");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <>
      <button
        onClick={() => setIsOpen(true)}
        className="rounded-md bg-primary px-3 py-1.5 text-xs text-primary-foreground hover:bg-primary/90"
      >
        📋 Paste from Clipboard
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="w-full max-w-2xl rounded-lg bg-background p-6 shadow-xl">
            <h2 className="mb-4 text-xl font-bold">Paste GPT-5 Expansion</h2>
            <p className="mb-2 text-sm text-muted-foreground">
              Topic: <strong>{topic}</strong>
            </p>

            {/* Recommended Prompt */}
            {outline && draft_md && (
              <div className="mb-4 rounded-lg border border-primary/20 bg-primary/5 p-4">
                <h3 className="mb-2 text-sm font-semibold">
                  💡 Recommended GPT-5 Expansion Prompt
                </h3>
                <button
                  type="button"
                  onClick={() => {
                    const prompt = buildGpt5ExpansionPrompt({
                      topic,
                      outlineJson: outline,
                      miniDraft: draft_md,
                    });
                    navigator.clipboard.writeText(prompt);
                    alert("Prompt copied to clipboard! ✅");
                  }}
                  className="mb-2 rounded-md bg-primary px-3 py-1 text-xs text-primary-foreground hover:bg-primary/90"
                >
                  Copy Full Prompt
                </button>
                <pre className="overflow-x-auto whitespace-pre-wrap text-xs">
                  {`You are a professional content writer.
Expand the following outline + draft into a 1,300–1,600 word article.
- Keep facts intact, natural tone, no repetition.
- Use transitions, examples, and subheadings.
- Target readability score 60–70.
- Markdown format only.`}
                </pre>
              </div>
            )}

            <form onSubmit={handleSubmit}>
              <div className="mb-4">
                <label className="mb-2 block text-sm font-medium">
                  Paste your expanded article here:
                </label>
                <textarea
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  onPaste={(e) => {
                    // Auto-paste on focus
                    setTimeout(() => {
                      const pasted = e.clipboardData.getData("text");
                      if (!content && pasted) {
                        setContent(pasted);
                      }
                    }, 0);
                  }}
                  placeholder="Paste your GPT-5 expanded article here..."
                  className="w-full rounded-md border bg-background px-4 py-2 font-mono text-sm"
                  rows={15}
                  required
                />
                <button
                  type="button"
                  onClick={handlePaste}
                  className="mt-2 text-xs text-primary hover:underline"
                >
                  📋 Or click to paste from clipboard
                </button>
              </div>

              <div className="flex gap-2">
                <button
                  type="submit"
                  disabled={isLoading || !content.trim()}
                  className="flex-1 rounded-md bg-primary px-4 py-2 text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
                >
                  {isLoading ? "Saving..." : "Save as Article"}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setIsOpen(false);
                    setContent("");
                  }}
                  className="rounded-md border px-4 py-2 hover:bg-muted"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

