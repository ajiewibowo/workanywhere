"use client"

import { useState } from "react"
import { Button } from "@/app/components/ui/button"
import { Input } from "@/app/components/ui/input"
import { Textarea } from "@/app/components/ui/textarea"
import { Checkbox } from "@/app/components/ui/checkbox"
import { Label } from "@/app/components/ui/label"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/app/components/ui/card"

/* ============================================================
   HIRE PAGE - POST REMOTE JOB FORM
   Employers can pay $199 via Stripe to post a job for 30 days
   ============================================================ */

export default function HirePage() {
  // ============================================================
  // STATE MANAGEMENT
  // ============================================================
  const [formData, setFormData] = useState({
    companyName: "",
    jobTitle: "",
    tags: "",
    jobDescription: "",
    applyUrl: "",
    companyEmail: "",
    receiveByEmail: false,
    highlightWithColor: false,
  })

  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState("")

  // ============================================================
  // FORM HANDLERS
  // ============================================================
  const handleInputChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    })
  }

  const handleCheckboxChange = (name: string, checked: boolean) => {
    setFormData({
      ...formData,
      [name]: checked,
    })
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError("")
    setIsLoading(true)

    try {
      // Validate required fields
      if (!formData.companyName || !formData.jobTitle || !formData.applyUrl || !formData.companyEmail) {
        setError("Please fill in all required fields")
        setIsLoading(false)
        return
      }

      // Call create session API (saves to Supabase first, then creates Stripe session)
      const response = await fetch("/api/hire/create-session", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(formData),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || "Failed to create checkout session")
      }

      // Redirect to Stripe Checkout
      if (data.url) {
        window.location.href = data.url
      } else {
        throw new Error("No checkout URL received")
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong")
      setIsLoading(false)
    }
  }

  // Calculate total price
  const basePrice = 199
  const highlightPrice = formData.highlightWithColor ? 49 : 0
  const totalPrice = basePrice + highlightPrice

  return (
    <div className="min-h-screen bg-background">
      {/* ============================================================
          HEADER SECTION
          ============================================================ */}
      <div className="border-b border-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <h1 className="text-4xl font-bold text-foreground mb-2">
            Hire from anywhere
          </h1>
          <p className="text-lg text-muted-foreground">
            Reach thousands of qualified remote candidates worldwide
          </p>
        </div>
      </div>

      {/* ============================================================
          MAIN CONTENT - TWO COLUMN LAYOUT
          ============================================================ */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* ============================================================
              LEFT COLUMN - FORM
              ============================================================ */}
          <div className="lg:col-span-2">
            <Card>
              <CardHeader>
                <CardTitle>Post a remote job</CardTitle>
                <CardDescription>
                  Fill in the details below. Your listing will be reviewed and published within 1 business day.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleSubmit} className="space-y-6">
                  {/* Company Name */}
                  <div className="space-y-2">
                    <Label htmlFor="companyName">
                      Company Name <span className="text-red-500">*</span>
                    </Label>
                    <Input
                      id="companyName"
                      name="companyName"
                      placeholder="e.g. Acme Inc."
                      value={formData.companyName}
                      onChange={handleInputChange}
                      required
                    />
                  </div>

                  {/* Job Title */}
                  <div className="space-y-2">
                    <Label htmlFor="jobTitle">
                      Job Title <span className="text-red-500">*</span>
                    </Label>
                    <Input
                      id="jobTitle"
                      name="jobTitle"
                      placeholder="e.g. Senior Frontend Engineer"
                      value={formData.jobTitle}
                      onChange={handleInputChange}
                      required
                    />
                  </div>

                  {/* Tags/Keywords */}
                  <div className="space-y-2">
                    <Label htmlFor="tags">Tags / Keywords / Stack</Label>
                    <Input
                      id="tags"
                      name="tags"
                      placeholder="e.g. React, TypeScript, Node.js"
                      value={formData.tags}
                      onChange={handleInputChange}
                    />
                    <p className="text-xs text-muted-foreground">
                      Comma-separated keywords to help candidates find your job
                    </p>
                  </div>

                  {/* Job Description */}
                  <div className="space-y-2">
                    <Label htmlFor="jobDescription">Job Description</Label>
                    <Textarea
                      id="jobDescription"
                      name="jobDescription"
                      placeholder="Describe the role, responsibilities, requirements, and benefits..."
                      value={formData.jobDescription}
                      onChange={handleInputChange}
                      rows={8}
                      className="min-h-[200px]"
                    />
                  </div>

                  {/* Apply URL */}
                  <div className="space-y-2">
                    <Label htmlFor="applyUrl">
                      Apply URL <span className="text-red-500">*</span>
                    </Label>
                    <Input
                      id="applyUrl"
                      name="applyUrl"
                      type="url"
                      placeholder="https://yourcompany.com/careers/apply"
                      value={formData.applyUrl}
                      onChange={handleInputChange}
                      required
                    />
                    <p className="text-xs text-muted-foreground">
                      Where candidates should apply for this position
                    </p>
                  </div>

                  {/* Company Email */}
                  <div className="space-y-2">
                    <Label htmlFor="companyEmail">
                      Company Email <span className="text-red-500">*</span>
                    </Label>
                    <Input
                      id="companyEmail"
                      name="companyEmail"
                      type="email"
                      placeholder="hiring@yourcompany.com"
                      value={formData.companyEmail}
                      onChange={handleInputChange}
                      required
                    />
                    <p className="text-xs text-muted-foreground">
                      For invoice and confirmation
                    </p>
                  </div>

                  {/* Checkboxes */}
                  <div className="space-y-4 pt-4 border-t border-border">
                    {/* Receive by Email */}
                    <div className="flex items-start space-x-3">
                      <Checkbox
                        id="receiveByEmail"
                        checked={formData.receiveByEmail}
                        onCheckedChange={(checked) =>
                          handleCheckboxChange("receiveByEmail", checked)
                        }
                      />
                      <div className="space-y-1 leading-none">
                        <Label
                          htmlFor="receiveByEmail"
                          className="text-sm font-medium cursor-pointer"
                        >
                          Receive applications by email
                        </Label>
                        <p className="text-xs text-muted-foreground">
                          Get notified when candidates apply through WorkAnywhere
                        </p>
                      </div>
                    </div>

                    {/* Highlight with Brand Color */}
                    <div className="flex items-start space-x-3">
                      <Checkbox
                        id="highlightWithColor"
                        checked={formData.highlightWithColor}
                        onCheckedChange={(checked) =>
                          handleCheckboxChange("highlightWithColor", checked)
                        }
                      />
                      <div className="space-y-1 leading-none">
                        <Label
                          htmlFor="highlightWithColor"
                          className="text-sm font-medium cursor-pointer"
                        >
                          Highlight with brand color{" "}
                          <span className="text-emerald-500">+$49</span>
                        </Label>
                        <p className="text-xs text-muted-foreground">
                          Make your listing stand out with a colored background
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Error Message */}
                  {error && (
                    <div className="p-4 bg-red-50 dark:bg-red-900/10 border border-red-200 dark:border-red-800 rounded-lg">
                      <p className="text-sm text-red-600 dark:text-red-400">
                        {error}
                      </p>
                    </div>
                  )}

                  {/* Submit Button */}
                  <Button
                    type="submit"
                    size="lg"
                    className="w-full bg-emerald-500 hover:bg-emerald-600 text-white"
                    disabled={isLoading}
                  >
                    {isLoading
                      ? "Processing..."
                      : `Post a remote job – $${totalPrice}`}
                  </Button>

                  <p className="text-xs text-center text-muted-foreground">
                    By submitting, you agree to our terms and conditions
                  </p>
                </form>
              </CardContent>
            </Card>
          </div>

          {/* ============================================================
              RIGHT COLUMN - PRICING & FAQ
              ============================================================ */}
          <div className="space-y-6">
            {/* Pricing Card */}
            <Card>
              <CardHeader>
                <CardTitle className="text-emerald-500">
                  ${basePrice} / 30 days
                </CardTitle>
                <CardDescription>What's included</CardDescription>
              </CardHeader>
              <CardContent>
                <ul className="space-y-3 text-sm">
                  <li className="flex items-start">
                    <span className="text-emerald-500 mr-2">✓</span>
                    <span>30 days featured listing</span>
                  </li>
                  <li className="flex items-start">
                    <span className="text-emerald-500 mr-2">✓</span>
                    <span>Reach qualified remote candidates</span>
                  </li>
                  <li className="flex items-start">
                    <span className="text-emerald-500 mr-2">✓</span>
                    <span>Distributed to our job newsletter</span>
                  </li>
                  <li className="flex items-start">
                    <span className="text-emerald-500 mr-2">✓</span>
                    <span>Share on social media</span>
                  </li>
                  <li className="flex items-start">
                    <span className="text-emerald-500 mr-2">✓</span>
                    <span>Company profile page</span>
                  </li>
                  <li className="flex items-start">
                    <span className="text-emerald-500 mr-2">✓</span>
                    <span>Priority support</span>
                  </li>
                </ul>
              </CardContent>
            </Card>

            {/* FAQ Card */}
            <Card>
              <CardHeader>
                <CardTitle>Frequently asked</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <h4 className="text-sm font-semibold mb-1">
                    How long until my job is live?
                  </h4>
                  <p className="text-sm text-muted-foreground">
                    We review all submissions within 1 business day. Most jobs
                    go live within a few hours.
                  </p>
                </div>

                <div>
                  <h4 className="text-sm font-semibold mb-1">
                    Can I edit after posting?
                  </h4>
                  <p className="text-sm text-muted-foreground">
                    Yes! Email us at{" "}
                    <a
                      href="mailto:hello@workanywhere.pro"
                      className="text-emerald-500 hover:underline"
                    >
                      hello@workanywhere.pro
                    </a>{" "}
                    with changes.
                  </p>
                </div>

                <div>
                  <h4 className="text-sm font-semibold mb-1">
                    Do you offer refunds?
                  </h4>
                  <p className="text-sm text-muted-foreground">
                    Yes, full refund if we can't publish your listing within 7
                    days.
                  </p>
                </div>

                <div>
                  <h4 className="text-sm font-semibold mb-1">
                    Who will see my job?
                  </h4>
                  <p className="text-sm text-muted-foreground">
                    Your job will be visible to thousands of remote job seekers
                    on WorkAnywhere.pro and included in our weekly newsletter.
                  </p>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  )
}
