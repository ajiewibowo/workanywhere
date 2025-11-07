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

export function SheetContent({
  children,
  side = "right",
  className = ""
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

  const sideClasses = {
    right: "right-0 top-0 h-full w-3/4 sm:w-96",
    left: "left-0 top-0 h-full w-3/4 sm:w-96",
    top: "top-0 left-0 w-full h-3/4 sm:h-96",
    bottom: "bottom-0 left-0 w-full h-3/4 sm:h-96",
  }

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/50 z-50 backdrop-blur-sm"
        onClick={() => setOpen(false)}
      />

      {/* Sheet */}
      <div
        className={`fixed ${sideClasses[side]} bg-background z-50 shadow-lg border-l border-border ${className}`}
      >
        {children}
      </div>
    </>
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
    <div className={`px-6 py-4 border-b border-border ${className}`}>
      {children}
    </div>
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
