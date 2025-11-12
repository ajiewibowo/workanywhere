"use client";

import { useState } from "react";
import { PasteDraftButton } from "./paste-draft-button";
import { DraftDetailDrawer } from "./draft-detail-drawer";
import { BatchDraftButton } from "./batch-draft-button";

type Draft = {
  id: string;
  slug: string;
  topic: string;
  outline: string | null;
  draft_md: string | null;
  word_count: number | null;
  flesch: number | null;
  status: 'draft' | 'ready_for_gpt5' | 'imported';
  note?: string | null;
  created_at: string;
};

function getDraftStatusBadge(status: Draft["status"]) {
  const map = {
    draft: { text: "Draft", className: "bg-amber-500/10 text-amber-400" },
    ready_for_gpt5: { text: "Ready for GPT-5", className: "bg-emerald-500/10 text-emerald-400" },
    imported: { text: "Imported", className: "bg-sky-500/10 text-sky-400" },
  } as const;
  return map[status] ?? map.draft;
}

function parseNote(note?: string | null) {
  const flags: string[] = [];
  if (!note) return { flags };
  const kv = Object.fromEntries(note.split(";").map(s=>s.split(":").map(x=>x.trim())).filter(a=>a.length===2));
  if (kv.source) flags.push(`src:${kv.source}`);
  if (kv.window) flags.push(`win:${kv.window}d`);
  if (kv.jobs) flags.push(`jobs:${kv.jobs}`);
  return { source: kv.source, windowDays: Number(kv.window)||undefined, jobs: Number(kv.jobs)||undefined, flags };
}

interface DraftsTableProps {
  drafts: Draft[];
}

export default function DraftsTable({ drafts }: DraftsTableProps) {
  const [selectedDraft, setSelectedDraft] = useState<Draft | null>(null);

  return (
    <>
      <div className="mb-4 flex items-center justify-between">
        <div />
        <BatchDraftButton />
      </div>

      <div className="overflow-x-auto rounded-lg border">
        <table className="w-full">
          <thead className="border-b bg-muted/50">
            <tr>
              <th className="px-4 py-3 text-left text-sm font-medium">Topic</th>
              <th className="px-4 py-3 text-left text-sm font-medium">Status</th>
              <th className="px-4 py-3 text-left text-sm font-medium">Word Count</th>
              <th className="px-4 py-3 text-left text-sm font-medium">Flesch</th>
              <th className="px-4 py-3 text-left text-sm font-medium">Source</th>
              <th className="px-4 py-3 text-left text-sm font-medium">Created</th>
              <th className="px-4 py-3 text-left text-sm font-medium">Actions</th>
            </tr>
          </thead>
          <tbody>
            {drafts.map((draft) => {
              const noteInfo = parseNote(draft.note);
              const badge = getDraftStatusBadge(draft.status);
              return (
                <tr key={draft.slug} className="border-b hover:bg-muted/30">
                  <td className="px-4 py-3">
                    <span className="font-medium">{draft.topic}</span>
                    <br />
                    <span className="text-xs text-muted-foreground">{draft.slug}</span>
                  </td>
                  <td className="px-4 py-3">
                    <span className={`rounded-full px-2 py-1 text-xs ${badge.className}`}>
                      {badge.text}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-sm">{draft.word_count || "N/A"}</td>
                  <td className="px-4 py-3 text-sm">
                    {draft.flesch ? draft.flesch.toFixed(1) : "N/A"}
                  </td>
                  <td className="px-4 py-3 text-xs text-muted-foreground">
                    {noteInfo.flags.length > 0 ? noteInfo.flags.join(", ") : "-"}
                  </td>
                  <td className="px-4 py-3 text-sm">
                    {draft.created_at
                      ? new Date(draft.created_at).toLocaleDateString()
                      : "N/A"}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex flex-col gap-1">
                      <button
                        onClick={() => setSelectedDraft(draft)}
                        className="rounded-md border px-2 py-1 text-xs hover:bg-muted"
                      >
                        {draft.status === 'imported' ? '📄 View Draft' : 'Open'}
                      </button>
                      {draft.status === 'imported' && (
                        <a
                          href={`/blog/preview/${draft.slug}`}
                          className="rounded-md bg-primary/10 border border-primary/20 px-2 py-1 text-xs text-primary hover:bg-primary/20 text-center"
                        >
                          📰 View Article
                        </a>
                      )}
                      <PasteDraftButton
                        draftId={draft.id}
                        slug={draft.slug}
                        topic={draft.topic}
                        outline={draft.outline || ""}
                        draft_md={draft.draft_md}
                      />
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {selectedDraft && (
        <DraftDetailDrawer
          draft={selectedDraft}
          isOpen={!!selectedDraft}
          onClose={() => setSelectedDraft(null)}
        />
      )}
    </>
  );
}

