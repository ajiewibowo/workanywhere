import Link from "next/link"
import { Suspense } from "react"
import { Button } from "@/app/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/app/components/ui/card"
import { JobSummaryFromSession } from "./job-summary-from-session"

/* ============================================================
   SUCCESS PAGE - JOB POSTING CONFIRMATION
   Displayed after successful Stripe payment
   ============================================================ */

export default function HireSuccessPage() {
  return (
    <div className="min-h-screen bg-background flex items-center justify-center px-4">
      <div className="max-w-2xl w-full">
        <Card className="text-center">
          <CardHeader className="space-y-4">
            {/* Success Icon */}
            <div className="mx-auto w-16 h-16 bg-emerald-100 dark:bg-emerald-900/20 rounded-full flex items-center justify-center">
              <svg
                className="w-8 h-8 text-emerald-500"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M5 13l4 4L19 7"
                />
              </svg>
            </div>

            {/* Title */}
            <CardTitle className="text-3xl font-bold text-foreground">
              Your job has been received
            </CardTitle>

            {/* Description */}
            <CardDescription className="text-lg">
              Thank you for posting with WorkAnywhere! We'll review your job listing and publish it within 1 business day.
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-6 pt-6">
            {/* Next Steps */}
            <div className="bg-muted/50 rounded-lg p-6 text-left space-y-4">
              <h3 className="font-semibold text-foreground">What happens next?</h3>
              <ul className="space-y-3 text-sm text-muted-foreground">
                <li className="flex items-start">
                  <span className="text-emerald-500 mr-2 mt-0.5">1.</span>
                  <span>We'll review your job posting for quality and compliance</span>
                </li>
                <li className="flex items-start">
                  <span className="text-emerald-500 mr-2 mt-0.5">2.</span>
                  <span>You'll receive a confirmation email with your receipt</span>
                </li>
                <li className="flex items-start">
                  <span className="text-emerald-500 mr-2 mt-0.5">3.</span>
                  <span>Your job will go live on WorkAnywhere.pro within 24 hours</span>
                </li>
                <li className="flex items-start">
                  <span className="text-emerald-500 mr-2 mt-0.5">4.</span>
                  <span>We'll share it in our newsletter and social media</span>
                </li>
              </ul>
            </div>

            {/* Support Info */}
            <div className="text-sm text-muted-foreground">
              <p>
                Need to make changes or have questions?{" "}
                <a
                  href="mailto:hello@workanywhere.pro"
                  className="text-emerald-500 hover:underline font-medium"
                >
                  Contact us
                </a>
              </p>
            </div>

            {/* CTA Buttons */}
            <div className="flex flex-col sm:flex-row gap-3 justify-center pt-4">
              <Link href="/">
                <Button size="lg" className="bg-emerald-500 hover:bg-emerald-600 text-white w-full sm:w-auto">
                  Back to homepage
                </Button>
              </Link>
              <Link href="/hire">
                <Button variant="outline" size="lg" className="w-full sm:w-auto">
                  Post another job
                </Button>
              </Link>
            </div>
          </CardContent>
        </Card>

        {/* Additional Help Section */}
        <div className="mt-8 text-center">
          <p className="text-sm text-muted-foreground">
            Looking for remote talent?{" "}
            <Link href="/companies" className="text-emerald-500 hover:underline">
              Browse our company directory
            </Link>
          </p>
        </div>

        {/* Job Summary from Session */}
        <Suspense fallback={<div className="mt-8"><p className="text-sm text-muted-foreground">Loading job details…</p></div>}>
          <JobSummaryFromSession />
        </Suspense>
      </div>
    </div>
  )
}
