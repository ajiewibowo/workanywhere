"use client"

import { useState } from "react"
import { Badge } from "@/app/components/ui/badge"
import { Button } from "@/app/components/ui/button"
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/app/components/ui/sheet"
import { formatDistanceToNow } from "date-fns"

interface PendingJobPost {
  id: string
  stripe_session_id: string | null
  stripe_payment_status: string
  company_name: string
  job_title: string
  tags: string | null
  job_description: string | null
  apply_url: string
  company_email: string
  highlight: boolean
  receive_by_email: boolean
  amount: number
  created_at: string
}

function formatRelativeTime(dateString: string | null): {
  relative: string
  absolute: string
} {
  if (!dateString) {
    return { relative: "—", absolute: "" }
  }

  try {
    const date = new Date(dateString)
    if (Number.isNaN(date.getTime())) {
      return { relative: "—", absolute: "" }
    }

    const relative = formatDistanceToNow(date, { addSuffix: true })
    const absolute = date.toISOString().split("T")[0] // yyyy-mm-dd

    return { relative, absolute }
  } catch {
    return { relative: "—", absolute: "" }
  }
}

function formatAmount(amount: number): string {
  const amountInDollars = amount / 100
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
  }).format(amountInDollars)
}

function getPaymentStatusBadgeVariant(
  status: string
): "success" | "secondary" | "warning" {
  const normalized = status.toLowerCase()
  if (normalized === "paid") {
    return "success" // green
  }
  if (normalized === "unpaid") {
    return "secondary" // gray
  }
  return "warning" // amber for other statuses
}

interface JobPostsTableProps {
  posts: PendingJobPost[]
}

export function JobPostsTable({ posts }: JobPostsTableProps) {
  const [selectedJob, setSelectedJob] = useState<PendingJobPost | null>(null)
  const [isSheetOpen, setIsSheetOpen] = useState(false)

  const handleViewJob = (post: PendingJobPost) => {
    setSelectedJob(post)
    setIsSheetOpen(true)
  }

  const handleCloseSheet = () => {
    setIsSheetOpen(false)
    // Clear selected job after animation
    setTimeout(() => setSelectedJob(null), 200)
  }

  return (
    <>
      <div className="rounded-lg border border-border bg-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-muted/50 border-b border-border">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                  Company
                </th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                  Job Title
                </th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                  Email
                </th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                  Paid
                </th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                  Highlight
                </th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                  Amount
                </th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                  Created
                </th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {posts.map((post) => {
                const { relative, absolute } = formatRelativeTime(
                  post.created_at
                )

                return (
                  <tr
                    key={post.id}
                    className="hover:bg-muted/30 transition-colors"
                  >
                    <td className="px-4 py-3 text-sm font-medium text-foreground">
                      {post.company_name}
                    </td>
                    <td className="px-4 py-3 text-sm text-foreground">
                      {post.job_title}
                    </td>
                    <td className="px-4 py-3 text-sm">
                      <a
                        href={`mailto:${post.company_email}`}
                        className="text-emerald-500 hover:underline"
                      >
                        {post.company_email}
                      </a>
                    </td>
                    <td className="px-4 py-3 text-sm">
                      <Badge
                        variant={getPaymentStatusBadgeVariant(
                          post.stripe_payment_status
                        )}
                      >
                        {post.stripe_payment_status}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-sm">
                      {post.highlight ? (
                        <Badge variant="info">Yes</Badge>
                      ) : (
                        <span className="text-muted-foreground">No</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-sm text-foreground font-medium">
                      {formatAmount(post.amount)}
                    </td>
                    <td className="px-4 py-3 text-sm">
                      <div className="flex flex-col">
                        <span className="text-foreground">{relative}</span>
                        {absolute && (
                          <span className="text-xs text-muted-foreground mt-0.5">
                            {absolute}
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-sm">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleViewJob(post)}
                      >
                        View
                      </Button>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Detail Sheet */}
      <Sheet open={isSheetOpen} onOpenChange={handleCloseSheet}>
        <SheetContent side="right" className="w-[90vw] max-w-md sm:max-w-lg">
          {selectedJob && (
            <>
              <SheetHeader>
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <SheetTitle className="text-xl">
                      {selectedJob.company_name} - {selectedJob.job_title}
                    </SheetTitle>
                    <div className="flex items-center gap-2 mt-2">
                      <Badge
                        variant={getPaymentStatusBadgeVariant(
                          selectedJob.stripe_payment_status
                        )}
                      >
                        {selectedJob.stripe_payment_status}
                      </Badge>
                      <span className="text-sm font-medium text-foreground">
                        {formatAmount(selectedJob.amount)}
                      </span>
                    </div>
                  </div>
                  <button
                    onClick={handleCloseSheet}
                    className="ml-4 rounded-sm opacity-70 ring-offset-background transition-opacity hover:opacity-100 focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2"
                    aria-label="Close"
                  >
                    <svg
                      className="h-4 w-4"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M6 18L18 6M6 6l12 12"
                      />
                    </svg>
                  </button>
                </div>
              </SheetHeader>

              <div className="mt-6 space-y-6">
                {/* Company Name */}
                <div>
                  <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1">
                    Company Name
                  </p>
                  <p className="text-sm text-foreground">{selectedJob.company_name}</p>
                </div>

                {/* Job Title */}
                <div>
                  <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1">
                    Job Title
                  </p>
                  <p className="text-sm text-foreground">{selectedJob.job_title}</p>
                </div>

                {/* Company Email */}
                <div>
                  <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1">
                    Company Email
                  </p>
                  <a
                    href={`mailto:${selectedJob.company_email}`}
                    className="text-sm text-emerald-500 hover:underline"
                  >
                    {selectedJob.company_email}
                  </a>
                </div>

                {/* Apply URL */}
                <div>
                  <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1">
                    Apply URL
                  </p>
                  <a
                    href={selectedJob.apply_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-sm text-emerald-500 hover:underline break-all"
                  >
                    {selectedJob.apply_url}
                  </a>
                </div>

                {/* Tags */}
                {selectedJob.tags && (
                  <div>
                    <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1">
                      Tags
                    </p>
                    <p className="text-sm text-foreground">{selectedJob.tags}</p>
                  </div>
                )}

                {/* Highlight */}
                <div>
                  <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1">
                    Highlight
                  </p>
                  <p className="text-sm text-foreground">
                    {selectedJob.highlight ? "Yes" : "No"}
                  </p>
                </div>

                {/* Receive by Email */}
                <div>
                  <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1">
                    Receive by Email
                  </p>
                  <p className="text-sm text-foreground">
                    {selectedJob.receive_by_email ? "Yes" : "No"}
                  </p>
                </div>

                {/* Payment Status */}
                <div>
                  <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1">
                    Payment Status
                  </p>
                  <Badge
                    variant={getPaymentStatusBadgeVariant(
                      selectedJob.stripe_payment_status
                    )}
                  >
                    {selectedJob.stripe_payment_status}
                  </Badge>
                </div>

                {/* Stripe Session ID */}
                {selectedJob.stripe_session_id && (
                  <div>
                    <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1">
                      Stripe Session ID
                    </p>
                    <p className="text-xs text-muted-foreground font-mono break-all">
                      {selectedJob.stripe_session_id}
                    </p>
                  </div>
                )}

                {/* Created At */}
                <div>
                  <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1">
                    Created At
                  </p>
                  <div className="text-sm text-foreground">
                    {formatRelativeTime(selectedJob.created_at).relative}
                    {formatRelativeTime(selectedJob.created_at).absolute && (
                      <span className="text-muted-foreground ml-2">
                        ({formatRelativeTime(selectedJob.created_at).absolute})
                      </span>
                    )}
                  </div>
                </div>

                {/* Job Description */}
                <div>
                  <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">
                    Job Description
                  </p>
                  <div className="mt-2 max-h-[400px] overflow-y-auto rounded-md border border-border bg-muted/30 p-3 text-sm leading-relaxed whitespace-pre-line">
                    {selectedJob.job_description || "No description provided."}
                  </div>
                </div>
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>
    </>
  )
}

