"use client";

import { ReactNode, createContext, useContext, useMemo } from "react";
import {
  Tooltip,
  TooltipTrigger,
  TooltipContent,
  TooltipProvider,
} from "@/app/components/ui/tooltip";
import Link from "next/link";

type TermSummary = {
  slug: string;
  title: string;
  excerpt?: string | null;
  url: string;
};

type TermTooltipContextValue = {
  getTerm: (slug: string) => TermSummary | undefined;
};

const TermTooltipContext = createContext<TermTooltipContextValue | null>(null);

interface TermTooltipProviderProps {
  terms: TermSummary[];
  children: ReactNode;
}

export function TermTooltipProvider({
  terms,
  children,
}: TermTooltipProviderProps) {
  const value = useMemo(() => {
    const map = new Map<string, TermSummary>();
    for (const term of terms) {
      map.set(term.slug, term);
    }
    return {
      getTerm: (slug: string) => map.get(slug),
    };
  }, [terms]);

  return (
    <TermTooltipContext.Provider value={value}>
      <TooltipProvider delayDuration={150}>{children}</TooltipProvider>
    </TermTooltipContext.Provider>
  );
}

function useTermTooltip() {
  const ctx = useContext(TermTooltipContext);
  if (!ctx) {
    throw new Error("RemoteTerm must be used within a TermTooltipProvider");
  }
  return ctx;
}

interface RemoteTermProps {
  slug: string;
  children: ReactNode;
}

export function RemoteTerm({ slug, children }: RemoteTermProps) {
  const { getTerm } = useTermTooltip();
  const term = getTerm(slug);

  if (!term) {
    return (
      <Link
        href={`/definitions/${slug}`}
        className="underline decoration-dotted underline-offset-2 hover:text-primary transition-colors"
      >
        {children}
      </Link>
    );
  }

  const shortTitle =
    term.title?.includes(" (")
      ? term.title.split(" (")[0]
      : term.title;

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Link
          href={term.url}
          className="underline decoration-dotted underline-offset-2 cursor-help hover:text-primary transition-colors"
        >
          {children}
        </Link>
      </TooltipTrigger>
      <TooltipContent className="w-64 max-w-xs p-3 rounded-xl bg-popover border border-border shadow-lg">
        <div className="font-semibold text-amber-300 mb-1 leading-snug line-clamp-2">
          {shortTitle}
        </div>

        {term.excerpt && (
          <p className="text-xs text-muted-foreground mb-2 line-clamp-3 leading-relaxed">
            {term.excerpt}
          </p>
        )}

        <p className="text-[10px] uppercase tracking-wide text-muted-foreground opacity-70">
          View full definition →
        </p>
      </TooltipContent>
    </Tooltip>
  );
}

