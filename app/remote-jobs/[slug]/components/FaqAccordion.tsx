"use client";

import { useState } from "react";

export default function FaqAccordion({ text }: { text: string }) {
  if (!text || text.length < 5) return null;

  // Expecting format with Q: and A:
  const pairs = text
    .split("Q:")
    .map((p) => p.trim())
    .filter((p) => p.length > 0)
    .map((p) => {
      const [q, a] = p.split("A:");
      return { q: q?.trim(), a: a?.trim() };
    })
    .filter((x) => x.q && x.a);

  if (pairs.length === 0) return null;

  return (
    <div className="space-y-4">
      {pairs.map((item, idx) => (
        <AccordionItem key={idx} q={item.q!} a={item.a!} />
      ))}
    </div>
  );
}

function AccordionItem({ q, a }: { q: string; a: string }) {
  const [open, setOpen] = useState(false);

  return (
    <div className="border rounded-xl p-4 bg-gray-900 hover:bg-gray-800 transition shadow-sm hover:shadow-md">
      <button
        onClick={() => setOpen(!open)}
        className="w-full text-left font-semibold text-sm"
      >
        {q}
      </button>

      {open && (
        <p className="mt-3 text-gray-300 text-sm leading-relaxed pl-1 pr-1">
          {a}
        </p>
      )}
    </div>
  );
}
