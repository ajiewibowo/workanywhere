"use client";

import * as React from "react";

type TooltipContextValue = {
  isOpen: boolean;
  setIsOpen: (open: boolean) => void;
  side: "top" | "bottom" | "left" | "right";
  delayDuration: number;
};

const TooltipContext = React.createContext<TooltipContextValue | null>(null);

interface TooltipProps {
  children: React.ReactNode;
  side?: "top" | "bottom" | "left" | "right";
  delayDuration?: number;
}

export function Tooltip({ 
  children, 
  side = "top",
  delayDuration = 150 
}: TooltipProps) {
  const [isOpen, setIsOpen] = React.useState(false);

  const contextValue = React.useMemo(
    () => ({
      isOpen,
      setIsOpen,
      side,
      delayDuration,
    }),
    [isOpen, side, delayDuration]
  );

  return (
    <TooltipContext.Provider value={contextValue}>
      <div className="relative inline-block">{children}</div>
    </TooltipContext.Provider>
  );
}

export function TooltipProvider({ 
  children,
  delayDuration = 150 
}: { 
  children: React.ReactNode;
  delayDuration?: number;
}) {
  return <>{children}</>;
}

export function TooltipTrigger({ 
  children, 
  asChild 
}: { 
  children: React.ReactNode; 
  asChild?: boolean;
}) {
  const context = React.useContext(TooltipContext);
  const timeoutRef = React.useRef<NodeJS.Timeout | null>(null);

  if (!context) {
    return <>{children}</>;
  }

  const handleMouseEnter = React.useCallback((e: React.MouseEvent) => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }
    timeoutRef.current = setTimeout(() => {
      context.setIsOpen(true);
    }, context.delayDuration);

    if (React.isValidElement(children)) {
      const childProps = children.props as Record<string, unknown>;
      if (typeof childProps.onMouseEnter === 'function') {
        childProps.onMouseEnter(e);
      }
    }
  }, [context, children]);

  const handleMouseLeave = React.useCallback((e: React.MouseEvent) => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }
    context.setIsOpen(false);

    if (React.isValidElement(children)) {
      const childProps = children.props as Record<string, unknown>;
      if (typeof childProps.onMouseLeave === 'function') {
        childProps.onMouseLeave(e);
      }
    }
  }, [context, children]);

  React.useEffect(() => {
    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, []);

  if (asChild && React.isValidElement(children)) {
    return React.cloneElement(children as React.ReactElement<any>, {
      onMouseEnter: handleMouseEnter,
      onMouseLeave: handleMouseLeave,
    });
  }

  return (
    <div onMouseEnter={handleMouseEnter} onMouseLeave={handleMouseLeave}>
      {children}
    </div>
  );
}

export function TooltipContent({ 
  children,
  className = "",
  side
}: { 
  children: React.ReactNode;
  className?: string;
  side?: "top" | "bottom" | "left" | "right";
}) {
  const context = React.useContext(TooltipContext);
  if (!context) {
    return null;
  }

  const tooltipSide = side || context.side;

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

  if (!context.isOpen) {
    return null;
  }

  return (
    <div 
      className={`absolute z-50 px-3 py-2 text-sm text-popover-foreground bg-popover border border-border rounded-md shadow-lg ${sideClasses[tooltipSide]} ${className}`}
      onMouseEnter={() => context.setIsOpen(true)}
      onMouseLeave={() => context.setIsOpen(false)}
    >
      {children}
      <div className={arrowClasses[tooltipSide]} />
    </div>
  );
}

