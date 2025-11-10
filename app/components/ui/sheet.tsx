"use client"

import * as React from "react"

interface SheetProps {
  children: React.ReactNode
  open?: boolean
  onOpenChange?: (open: boolean) => void
}

const SheetContext = React.createContext<{
  open: boolean
  setOpen: (open: boolean) => void
}>({
  open: false,
  setOpen: () => {},
})

export function Sheet({ children, open: controlledOpen, onOpenChange }: SheetProps) {
  const [uncontrolledOpen, setUncontrolledOpen] = React.useState(false)
  const open = controlledOpen ?? uncontrolledOpen
  const setOpen = (newOpen: boolean) => {
    if (onOpenChange) {
      onOpenChange(newOpen)
    } else {
      setUncontrolledOpen(newOpen)
    }
  }

  return (
    <SheetContext.Provider value={{ open, setOpen }}>
      {children}
    </SheetContext.Provider>
  )
}

export function SheetTrigger({
  children,
  asChild
}: {
  children: React.ReactNode
  asChild?: boolean
}) {
  const { setOpen } = React.useContext(SheetContext)

  return (
    <div onClick={() => setOpen(true)}>
      {children}
    </div>
  )
}

export function SheetHeader({
  children,
  className = ""
}: {
  children: React.ReactNode
  className?: string
}) {
  return (
    <div className={`flex items-center justify-between px-6 py-4 border-b border-border ${className}`}>
      {children}
    </div>
  )
}

SheetHeader.displayName = "SheetHeader"

export function SheetContent({
  children,
  side = "right",
  className = "",
}: {
  children: React.ReactNode
  side?: "left" | "right" | "top" | "bottom"
  className?: string
}) {
  const { open, setOpen } = React.useContext(SheetContext)

  React.useEffect(() => {
    if (open) {
      document.body.style.overflow = "hidden"
      return () => {
        document.body.style.overflow = "unset"
      }
    }
  }, [open])

  if (!open) return null

  // Extract header if exists
  const childrenArray = React.Children.toArray(children)
  const headerIndex = childrenArray.findIndex(
    (child) =>
      React.isValidElement(child) &&
      (child.type === SheetHeader ||
        (typeof child.type === "function" &&
          (child.type as any).displayName === "SheetHeader"))
  )

  const header = headerIndex >= 0 ? childrenArray[headerIndex] : null
  const content =
    headerIndex >= 0
      ? childrenArray.filter((_, i) => i !== headerIndex)
      : childrenArray

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 z-[59] bg-black/70 backdrop-blur-sm"
        onClick={() => setOpen(false)}
        aria-hidden="true"
      />

      {/* Fullscreen container */}
      <div
        className="fixed inset-0 z-[60] flex"
        role="dialog"
        aria-modal="true"
      >
        {/* Panel */}
        <div
          className={`ml-auto flex h-full w-[80vw] flex-col bg-background shadow-xl ${className || "max-w-xs"}`}
        >
          {header}
          <div className="flex-1 overflow-y-auto px-6 py-4">
            {content}
          </div>
        </div>
      </div>
    </>
  )
}

export function SheetTitle({
  children,
  className = ""
}: {
  children: React.ReactNode
  className?: string
}) {
  return (
    <h2 className={`text-lg font-semibold ${className}`}>
      {children}
    </h2>
  )
}
