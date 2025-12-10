// components/role/QuickFactsCard.tsx

"use client";

import React from "react";
import { QuickFactItem } from "@/lib/roles/build-quick-facts";

export function QuickFactsCard({ facts }: { facts: QuickFactItem[] }) {
  return (
    <div className="rounded-xl bg-gray-900 p-6 border border-gray-800 w-full">
      <h3 className="text-lg font-semibold mb-4 text-white">Quick Facts</h3>

      <div className="space-y-4">
        {facts.map((f) => (
          <div key={f.id} className="flex flex-col">
            <span className="text-gray-400 text-sm uppercase tracking-wide">
              {f.label}
            </span>

            <span className="text-white font-medium">{f.value}</span>

            {f.tag && (
              <span className="inline-block mt-1 text-xs px-2 py-1 rounded bg-emerald-900/40 text-emerald-300 w-fit">
                {f.tag}
              </span>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
