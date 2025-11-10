import { NextRequest, NextResponse } from "next/server"
import { getSupabaseAdmin } from "@/lib/supabase-client"

/* ============================================================
   GET JOB POST FROM SESSION API ROUTE
   Retrieves job posting data from Supabase using Stripe session ID
   ============================================================ */

export const runtime = "nodejs"

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const sessionId = searchParams.get("session_id") || searchParams.get("id")

    if (!sessionId) {
      return NextResponse.json(
        { error: "Missing session_id parameter" },
        { status: 400 }
      )
    }

    const supabase = getSupabaseAdmin()

    const { data, error } = await supabase
      .from("pending_job_posts")
      .select("*")
      .eq("stripe_session_id", sessionId)
      .single()

    if (error) {
      console.error("Error fetching job post:", error)
      return NextResponse.json(
        { error: "Job post not found" },
        { status: 404 }
      )
    }

    if (!data) {
      return NextResponse.json(
        { error: "Job post not found" },
        { status: 404 }
      )
    }

    // Format response to match expected structure
    return NextResponse.json({
      id: data.id,
      stripe_session_id: data.stripe_session_id,
      payment_status: data.stripe_payment_status,
      amount_total: data.amount,
      currency: "usd",
      customer_email: data.company_email,
      company_name: data.company_name,
      job_title: data.job_title,
      tags: data.tags,
      job_description: data.job_description,
      apply_url: data.apply_url,
      company_email: data.company_email,
      highlight: data.highlight,
      receive_by_email: data.receive_by_email,
      created_at: data.created_at,
    })
  } catch (error) {
    console.error("Error in GET /api/hire/job-post:", error)
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Failed to fetch job post",
      },
      { status: 500 }
    )
  }
}

