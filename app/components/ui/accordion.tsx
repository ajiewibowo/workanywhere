"use client";

import * as React from "react";
import { ChevronDown } from "lucide-react";

interface AccordionContextValue {
  value: string | null;
  onValueChange: (value: string | null) => void;
  type: "single" | "multiple";
}

const AccordionContext = React.createContext<AccordionContextValue | undefined>(undefined);

const AccordionItemContext = React.createContext<{ value: string } | undefined>(undefined);

interface AccordionProps {
  type?: "single" | "multiple";
  collapsible?: boolean;
  defaultValue?: string;
  value?: string;
  onValueChange?: (value: string | null) => void;
  children: React.ReactNode;
  className?: string;
}

export function Accordion({
  type = "single",
  collapsible = true,
  defaultValue,
  value: controlledValue,
  onValueChange: controlledOnValueChange,
  children,
  className = "",
}: AccordionProps) {
  const [uncontrolledValue, setUncontrolledValue] = React.useState<string | null>(
    defaultValue || null
  );

  const value = controlledValue ?? uncontrolledValue;
  const onValueChange = controlledOnValueChange ?? setUncontrolledValue;

  const handleValueChange = (itemValue: string | null) => {
    if (type === "single") {
      if (itemValue === null) {
        onValueChange(null);
      } else if (collapsible && value === itemValue) {
        onValueChange(null);
      } else {
        onValueChange(itemValue);
      }
    }
  };

  return (
    <AccordionContext.Provider value={{ value, onValueChange: handleValueChange, type }}>
      <div className={className}>{children}</div>
    </AccordionContext.Provider>
  );
}

interface AccordionItemProps {
  value: string;
  children: React.ReactNode;
  className?: string;
}

export function AccordionItem({ value, children, className = "" }: AccordionItemProps) {
  return (
    <AccordionItemContext.Provider value={{ value }}>
      <div className={`border-b border-border ${className}`}>
        {children}
      </div>
    </AccordionItemContext.Provider>
  );
}

interface AccordionTriggerProps {
  children: React.ReactNode;
  className?: string;
}

export function AccordionTrigger({ children, className = "" }: AccordionTriggerProps) {
  const accordionContext = React.useContext(AccordionContext);
  const itemContext = React.useContext(AccordionItemContext);

  if (!accordionContext || !itemContext) {
    throw new Error("AccordionTrigger must be used within Accordion and AccordionItem");
  }

  const isOpen = accordionContext.value === itemContext.value;

  return (
    <button
      type="button"
      onClick={() => accordionContext.onValueChange(itemContext.value)}
      className={`flex w-full items-center justify-between py-4 text-left font-medium transition-all hover:underline cursor-pointer ${className}`}
      aria-expanded={isOpen}
    >
      <span className="flex-1">{children}</span>
      <ChevronDown
        className={`h-4 w-4 shrink-0 text-muted-foreground transition-transform duration-200 ${
          isOpen ? "rotate-180" : ""
        }`}
      />
    </button>
  );
}

interface AccordionContentProps {
  children: React.ReactNode;
  className?: string;
}

export function AccordionContent({ children, className = "" }: AccordionContentProps) {
  const accordionContext = React.useContext(AccordionContext);
  const itemContext = React.useContext(AccordionItemContext);

  if (!accordionContext || !itemContext) {
    throw new Error("AccordionContent must be used within Accordion and AccordionItem");
  }

  const isOpen = accordionContext.value === itemContext.value;

  return (
    <div
      className={`overflow-hidden text-sm transition-all ${
        isOpen ? "max-h-[1000px] opacity-100" : "max-h-0 opacity-0"
      } ${className}`}
    >
      <div className="pb-4 pt-0 text-muted-foreground">{children}</div>
    </div>
  );
}
