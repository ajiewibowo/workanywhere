"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { updateDirectory } from "./actions";
import { Input } from "@/app/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/app/components/ui/select";
import { Button } from "@/app/components/ui/button";

type Props = {
  id: string;
  listing_check_strategy: "text" | "selector" | null;
  listing_check_selector: string | null;
};

export function ListingCheckStrategyEditor({
  id,
  listing_check_strategy,
  listing_check_selector,
}: Props) {
  const [strategy, setStrategy] = useState<"text" | "selector">(listing_check_strategy ?? "text");
  const [selector, setSelector] = useState(listing_check_selector ?? "");
  const [isPending, startTransition] = useTransition();
  const router = useRouter();

  const handleSave = () => {
    startTransition(async () => {
      try {
        const payload: any = {
          listing_check_strategy: strategy,
        };

        // only save selector when in selector mode
        if (strategy === "selector") {
          payload.listing_check_selector = selector.trim() || null;
        } else {
          // in text mode, we can clear selector
          payload.listing_check_selector = null;
        }

        await updateDirectory(id, payload);
        toast.success("Listing check strategy saved");
        router.refresh();
      } catch (err: any) {
        console.error("[ListingCheckStrategyEditor] Failed to save", err);
        toast.error(err?.message || "Failed to save strategy");
      }
    });
  };

  return (
    <div className="flex flex-col gap-1 max-w-[260px]">
      <div className="flex items-center gap-2">
        <Select
          value={strategy}
          onValueChange={(value) => setStrategy(value as "text" | "selector")}
        >
          <SelectTrigger className="h-7 w-[110px] text-xs">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="text">Text</SelectItem>
            <SelectItem value="selector">Selector</SelectItem>
          </SelectContent>
        </Select>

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

      {strategy === "selector" && (
        <Input
          placeholder={`.tool-card:has(a[href*="workanywhere.pro"])`}
          value={selector}
          onChange={(e) => setSelector(e.target.value)}
          className="h-7 text-xs"
          disabled={isPending}
        />
      )}
    </div>
  );
}
