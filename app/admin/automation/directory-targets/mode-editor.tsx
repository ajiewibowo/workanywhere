"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { updateDirectory } from "./actions";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/app/components/ui/select";

type ModeEditorProps = {
  id: string;
  mode: "auto" | "manual";
};

export function ModeEditor({ id, mode }: ModeEditorProps) {
  const [value, setValue] = useState<"auto" | "manual">(mode);
  const [isPending, startTransition] = useTransition();
  const router = useRouter();

  const handleChange = (newMode: string) => {
    const typedMode = newMode as "auto" | "manual";
    setValue(typedMode);

    startTransition(async () => {
      try {
        await updateDirectory(id, { mode: typedMode });
        toast.success(`Mode updated to ${typedMode}`);
        router.refresh();
      } catch (err: any) {
        console.error("[ModeEditor] Failed to save", err);
        toast.error(err?.message || "Failed to update mode");
        // Revert on error
        setValue(mode);
      }
    });
  };

  return (
    <Select
      value={value}
      onValueChange={handleChange}
    >
      <SelectTrigger className="h-7 w-[100px] text-xs">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="auto">auto</SelectItem>
        <SelectItem value="manual">manual</SelectItem>
      </SelectContent>
    </Select>
  );
}
