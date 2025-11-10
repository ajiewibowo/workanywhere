"use client"

import { useEffect, useState } from "react"
import { useSearchParams } from "next/navigation"
import { Card, CardContent, CardHeader, CardTitle } from "@/app/components/ui/card"

interface JobPostData {
  id: string
  stripe_session_id: string
  payment_status: string
  amount_total: number
  currency: string
  customer_email: string
  company_name: string
  job_title: string
  tags?: string
  job_description?: string
  apply_url: string
  company_email: string
  highlight: boolean
  receive_by_email: boolean
  created_at: string
}

export function JobSummaryFromSession() {
  const searchParams = useSearchParams()
  const sessionId = searchParams.get("session_id")
  const [jobPostData, setJobPostData] = useState<JobPostData | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!sessionId) {
      return
    }

    setLoading(true)
    setError(null)

    fetch(`/api/hire/job-post?session_id=${sessionId}`)
      .then((res) => {
        if (!res.ok) {
          throw new Error("Failed to load job details")
        }
        return res.json()
      })
      .then((data) => {
        setJobPostData(data)
        setLoading(false)
      })
      .catch((err) => {
        setError(err instanceof Error ? err.message : "Failed to load job details")
        setLoading(false)
      })
  }, [sessionId])

  if (!sessionId) {
    return (
      <div className="mt-8">
        <p className="text-sm text-muted-foreground">No session ID found.</p>
      </div>
    )
  }

  if (loading) {
    return (
      <div className="mt-8">
        <p className="text-sm text-muted-foreground">Loading job details…</p>
      </div>
    )
  }

  if (error) {
    return (
      <div className="mt-8">
        <p className="text-sm text-muted-foreground">{error}</p>
      </div>
    )
  }

  if (!jobPostData) {
    return null
  }

  const formatAmount = (amount: number, currency: string) => {
    const amountInDollars = amount / 100
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: currency.toUpperCase(),
    }).format(amountInDollars)
  }

  return (
    <div className="mt-8">
      <h3 className="text-sm font-medium text-foreground mb-4">Job details from your payment</h3>
      <Card>
        <CardHeader>
          <CardTitle className="text-xl">Job Summary</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Company Name */}
            {jobPostData.company_name && (
              <div>
                <p className="text-sm text-muted-foreground mb-1">Company</p>
                <p className="font-semibold text-foreground">{jobPostData.company_name}</p>
              </div>
            )}

            {/* Job Title */}
            {jobPostData.job_title && (
              <div>
                <p className="text-sm text-muted-foreground mb-1">Job Title</p>
                <p className="font-semibold text-foreground">{jobPostData.job_title}</p>
              </div>
            )}

            {/* Apply URL */}
            {jobPostData.apply_url && (
              <div>
                <p className="text-sm text-muted-foreground mb-1">Apply URL</p>
                <a
                  href={jobPostData.apply_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-medium text-emerald-500 hover:underline break-all"
                >
                  {jobPostData.apply_url}
                </a>
              </div>
            )}

            {/* Company Email */}
            {jobPostData.company_email && (
              <div>
                <p className="text-sm text-muted-foreground mb-1">Company Email</p>
                <a
                  href={`mailto:${jobPostData.company_email}`}
                  className="font-medium text-foreground hover:underline"
                >
                  {jobPostData.company_email}
                </a>
              </div>
            )}

            {/* Tags */}
            {jobPostData.tags && (
              <div>
                <p className="text-sm text-muted-foreground mb-1">Tags</p>
                <p className="font-medium text-foreground">{jobPostData.tags}</p>
              </div>
            )}

            {/* Job Description */}
            {jobPostData.job_description && (
              <div className="md:col-span-2">
                <p className="text-sm text-muted-foreground mb-1">Job Description</p>
                <p className="font-medium text-foreground whitespace-pre-wrap">{jobPostData.job_description}</p>
              </div>
            )}

            {/* Highlight */}
            <div>
              <p className="text-sm text-muted-foreground mb-1">Highlight</p>
              <p className="font-medium text-foreground">
                {jobPostData.highlight ? "Yes" : "No"}
              </p>
            </div>

            {/* Payment Status */}
            <div>
              <p className="text-sm text-muted-foreground mb-1">Payment Status</p>
              <p className="font-medium text-foreground capitalize">{jobPostData.payment_status}</p>
            </div>

            {/* Amount */}
            {jobPostData.amount_total && (
              <div>
                <p className="text-sm text-muted-foreground mb-1">Amount</p>
                <p className="font-semibold text-foreground">
                  {formatAmount(jobPostData.amount_total, jobPostData.currency || "usd")}
                </p>
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

