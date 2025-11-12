"use client";

import { useState } from "react";
import { buildGpt5ExpansionPrompt } from "@/lib/ai/prompts";
import Markdown from "react-markdown";

interface DraftDetailDrawerProps {
  draft: {
    slug: string;
    topic: string;
    outline: string | null;
    draft_md: string | null;
    note: string | null;
  };
  isOpen: boolean;
  onClose: () => void;
}

export function DraftDetailDrawer({
  draft,
  isOpen,
  onClose,
}: DraftDetailDrawerProps) {
  const [copied, setCopied] = useState<string | null>(null);

  if (!isOpen) return null;

  let outlineJson: { title: string; sections: Array<{ h2: string; desc: string }> } | null = null;
  try {
    if (draft.outline) {
      outlineJson = JSON.parse(draft.outline);
    }
  } catch (e) {
    outlineJson = null;
  }

  const handleCopy = async (text: string, type: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(type);
      setTimeout(() => setCopied(null), 2000);
    } catch (err) {
      console.error("Failed to copy:", err);
    }
  };

  const handleCopyGpt5Prompt = () => {
    if (!outlineJson || !draft.draft_md || !draft.outline) return;
    const prompt = buildGpt5ExpansionPrompt({
      topic: draft.topic,
      outlineJson: draft.outline,
      miniDraft: draft.draft_md,
    });
    handleCopy(prompt, "gpt5");
  };

  const handleCopyOutline = () => {
    if (!outlineJson) return;
    const outlineText = outlineJson.sections
      .map((s) => `## ${s.h2}\n${s.desc}`)
      .join("\n\n");
    handleCopy(`# ${outlineJson.title}\n\n${outlineText}`, "outline");
  };

  const handleCopyDraft = () => {
    if (!draft.draft_md) return;
    handleCopy(draft.draft_md, "draft");
  };

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 z-40 bg-black/50"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Drawer */}
      <div className="fixed right-0 top-0 z-50 h-full w-full max-w-2xl overflow-y-auto bg-background shadow-xl">
        <div className="sticky top-0 z-10 flex items-center justify-between border-b bg-background px-6 py-4">
          <h2 className="text-xl font-bold">{draft.topic}</h2>
          <button
            onClick={onClose}
            className="rounded-md p-2 hover:bg-muted"
            aria-label="Close"
          >
            ✕
          </button>
        </div>

        <div className="p-6 space-y-6">
          {/* Copy Tools */}
          <div className="flex flex-wrap gap-2">
            <button
              onClick={handleCopyGpt5Prompt}
              disabled={!outlineJson || !draft.draft_md}
              className="rounded-md bg-primary px-4 py-2 text-sm text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
            >
              {copied === "gpt5" ? "✓ Copied!" : "Copy GPT-5 Expansion Prompt"}
            </button>
            <button
              onClick={handleCopyOutline}
              disabled={!outlineJson}
              className="rounded-md border px-4 py-2 text-sm hover:bg-muted disabled:opacity-50"
            >
              {copied === "outline" ? "✓ Copied!" : "Copy Outline Only"}
            </button>
            <button
              onClick={handleCopyDraft}
              disabled={!draft.draft_md}
              className="rounded-md border px-4 py-2 text-sm hover:bg-muted disabled:opacity-50"
            >
              {copied === "draft" ? "✓ Copied!" : "Copy Mini Draft"}
            </button>
          </div>

          {/* Outline Section */}
          {outlineJson && (
            <div>
              <h3 className="mb-3 text-lg font-semibold">Outline</h3>
              <div className="rounded-lg border bg-muted/30 p-4">
                <h4 className="mb-3 text-base font-medium">{outlineJson.title}</h4>
                <div className="space-y-3">
                  {outlineJson.sections.map((section, idx) => (
                    <div key={idx} className="border-l-2 border-primary pl-3">
                      <h5 className="font-medium">{section.h2}</h5>
                      <p className="text-sm text-muted-foreground">{section.desc}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Mini Draft Section */}
          {draft.draft_md ? (
            <div>
              <h3 className="mb-3 text-lg font-semibold">Mini Draft</h3>
              <div className="prose prose-sm max-w-none rounded-lg border bg-muted/30 p-4">
                <Markdown>{draft.draft_md}</Markdown>
              </div>
            </div>
          ) : (
            <div className="rounded-lg border bg-muted/30 p-4 text-center text-muted-foreground">
              No draft generated yet. Run batch draft generation or generate individually.
            </div>
          )}
        </div>
      </div>
    </>
  );
}

