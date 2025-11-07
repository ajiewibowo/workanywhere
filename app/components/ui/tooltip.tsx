"use client";

import * as React from "react";

interface TooltipProps {
  children: React.ReactNode;
  content: string;
  side?: "top" | "bottom" | "left" | "right";
}

export function Tooltip({ children, content, side = "top" }: TooltipProps) {
  const [isOpen, setIsOpen] = React.useState(false);

  const sideClasses = {
    top: "bottom-full left-1/2 -translate-x-1/2 mb-2",
    bottom: "top-full left-1/2 -translate-x-1/2 mt-2",
    left: "right-full top-1/2 -translate-y-1/2 mr-2",
    right: "left-full top-1/2 -translate-y-1/2 ml-2",
  };

  const arrowClasses = {
    top: "absolute top-full left-1/2 -translate-x-1/2 border-4 border-transparent border-t-popover",
    bottom: "absolute bottom-full left-1/2 -translate-x-1/2 border-4 border-transparent border-b-popover",
    left: "absolute left-full top-1/2 -translate-y-1/2 border-4 border-transparent border-l-popover",
    right: "absolute right-full top-1/2 -translate-y-1/2 border-4 border-transparent border-r-popover",
  };

  return (
    <div
      className="relative inline-block"
      onMouseEnter={() => setIsOpen(true)}
      onMouseLeave={() => setIsOpen(false)}
    >
      {children}
      {isOpen && (
        <div className={`absolute z-50 px-2 py-1 text-xs text-popover-foreground bg-popover border border-border rounded-md shadow-md whitespace-nowrap ${sideClasses[side]}`}>
          {content}
          <div className={arrowClasses[side]} />
        </div>
      )}
    </div>
  );
}

export function TooltipProvider({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}

export function TooltipTrigger({ 
  children, 
  asChild 
}: { 
  children: React.ReactNode; 
  asChild?: boolean;
}) {
  return <>{children}</>;
}

export function TooltipContent({ 
  children,
  side = "top"
}: { 
  children: React.ReactNode;
  side?: "top" | "bottom" | "left" | "right";
}) {
  return <>{children}</>;
}

