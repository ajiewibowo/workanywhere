"use client"

import * as React from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { Menu, X } from "lucide-react"
import { ThemeToggle } from "./theme-toggle"
import { event } from "@/lib/gtag"

const navLinks = [
  { href: "/", label: "Jobs" },
  { href: "/companies", label: "Companies" },
  { href: "/guides", label: "Guides" },
  { href: "/newsletter", label: "Newsletter" },
]

export function Navbar() {
  const [open, setOpen] = React.useState(false)
  const router = useRouter()

  const handleHireClick = (location: 'header' | 'mobile') => {
    event('hire_cta_click', { location })
    router.push('/hire')
  }

  return (
    <>
      {/* Top navbar */}
      <nav className="fixed top-0 left-0 right-0 z-50 backdrop-blur-md bg-background/80 border-b border-border">
        <div className="mx-auto max-w-7xl px-4 md:px-8 py-3">
          <div className="flex items-center justify-between">
            {/* Logo */}
            <Link href="/" className="flex items-center gap-2">
              <img
                src="/favicon.svg"
                alt="WorkAnywhere.pro logo"
                className="h-5 w-5"
              />
              <span className="text-lg md:text-xl font-bold bg-gradient-to-r from-emerald-400 to-cyan-400 bg-clip-text text-transparent">
                WorkAnywhere.pro
              </span>
            </Link>

            {/* Desktop nav */}
            <div className="hidden md:flex items-center space-x-1">
              {navLinks.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  className="px-4 py-2 text-sm md:text-base font-medium text-foreground/80 hover:text-foreground hover:bg-accent rounded-lg transition-all duration-200"
                >
                  {link.label}
                </Link>
              ))}
              <Link
                href="/hire"
                onClick={(e) => {
                  e.preventDefault()
                  handleHireClick('header')
                }}
                className="ml-3 rounded-lg bg-amber-400 hover:bg-amber-500 text-amber-950 px-4 py-2 text-sm font-medium transition dark:bg-amber-300 dark:hover:bg-amber-400 dark:text-amber-900"
              >
                Post a Job
              </Link>
              <ThemeToggle />
            </div>

            {/* Mobile nav trigger */}
            <div className="flex md:hidden items-center space-x-2">
              <ThemeToggle />
              <button
                type="button"
                onClick={() => setOpen(true)}
                className="inline-flex items-center justify-center rounded-md border border-border bg-background/80 px-2 py-1 text-foreground hover:bg-accent focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:ring-offset-2 focus:ring-offset-background"
                aria-label="Open navigation menu"
              >
                <Menu className="h-5 w-5" />
              </button>
            </div>
          </div>
        </div>
      </nav>

      {/* Mobile menu overlay */}
      {open && (
        <div className="fixed inset-0 z-[60] md:hidden">
          {/* Backdrop */}
          <div
            className="absolute inset-0 bg-black/70 backdrop-blur-sm"
            onClick={() => setOpen(false)}
            aria-hidden="true"
          />

          {/* Sliding panel */}
          <div className="absolute inset-y-0 right-0 w-[80vw] max-w-xs h-full bg-background shadow-xl flex flex-col">
            {/* Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-border">
              <span className="text-lg font-semibold">Menu</span>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="inline-flex items-center justify-center rounded-md p-1 hover:bg-accent focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:ring-offset-2 focus:ring-offset-background"
                aria-label="Close navigation menu"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Scrollable links */}
            <div className="flex-1 overflow-y-auto px-6 py-4 space-y-2">
              {navLinks.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={() => setOpen(false)}
                  className="block px-4 py-3 text-base font-medium text-foreground/80 hover:text-foreground hover:bg-accent rounded-lg transition-all duration-200"
                >
                  {link.label}
                </Link>
              ))}
              <Link
                href="/hire"
                onClick={(e) => {
                  e.preventDefault()
                  handleHireClick('mobile')
                  setOpen(false)
                }}
                className="block rounded-lg bg-amber-400 hover:bg-amber-500 text-amber-950 px-4 py-3 text-base font-medium transition text-center dark:bg-amber-300 dark:hover:bg-amber-400 dark:text-amber-900"
              >
                Post a Job
              </Link>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
