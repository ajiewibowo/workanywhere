"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Input } from "@/app/components/ui/input";
import { Button } from "@/app/components/ui/button";
import { toast } from "sonner";
import { Pencil, ExternalLink } from "lucide-react";
import { updateDirectory } from "./actions";

type ListingCheckUrlEditorProps = {
  id: string;
  listing_check_url: string | null;
};

export function ListingCheckUrlEditor({
  id,
  listing_check_url,
}: ListingCheckUrlEditorProps) {
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState(listing_check_url ?? "");
  const [isPending, startTransition] = useTransition();
  const router = useRouter();

  const handleSave = () => {
    startTransition(async () => {
      try {
        const cleanValue = value.trim();
        const payload = { listing_check_url: cleanValue || null };

        const updated = await updateDirectory(id, payload);

        toast.success("Listing check URL saved");
        setEditing(false);

        // update local value so UI shows the latest even before refresh
        setValue(updated?.listing_check_url ?? cleanValue ?? "");

        // ensure the table data is refreshed from the server
        router.refresh();
      } catch (error: any) {
        console.error("[ListingCheckUrlEditor] Failed to save", error);
        toast.error(error?.message || "Failed to save listing check URL");
      }
    });
  };

  const handleCancel = () => {
    setValue(listing_check_url ?? "");
    setEditing(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      e.preventDefault();
      handleSave();
    }
    if (e.key === "Escape") {
      e.preventDefault();
      handleCancel();
    }
  };

  if (!editing) {
    return (
      <div className="flex items-center gap-2 max-w-[260px]">
        {value ? (
          <a
            href={value}
            target="_blank"
            rel="noreferrer"
            className="truncate text-xs text-sky-300 hover:underline"
          >
            {value}
          </a>
        ) : (
          <span className="text-xs text-slate-500">not set</span>
        )}
        <button
          type="button"
          onClick={() => setEditing(true)}
          className="text-slate-400 hover:text-slate-100"
        >
          <Pencil className="h-3 w-3" />
        </button>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-2 max-w-[260px]">
      <Input
        autoFocus
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onKeyDown={handleKeyDown}
        className="h-7 text-xs"
        disabled={isPending}
        placeholder="https://..."
      />
      <Button
        type="button"
        size="sm"
        className="h-7 px-3 text-xs"
        onClick={handleSave}
        disabled={isPending}
      >
        {isPending ? "Saving..." : "Save"}
      </Button>
    </div>
  );
}
