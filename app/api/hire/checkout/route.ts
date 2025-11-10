import { NextRequest, NextResponse } from "next/server"

/* ============================================================
   STRIPE CHECKOUT API ROUTE
   Creates a Stripe Checkout Session for job posting payment
   ============================================================ */

// Force Node.js runtime for Stripe SDK compatibility
export const runtime = "nodejs"

interface CheckoutRequestBody {
  companyName: string
  jobTitle: string
  tags: string
  jobDescription: string
  applyUrl: string
  companyEmail: string
  receiveByEmail: boolean
  highlightWithColor: boolean
}

export async function POST(request: NextRequest) {
  try {
    // ============================================================
    // PARSE REQUEST BODY
    // ============================================================
    const body: CheckoutRequestBody = await request.json()

    const {
      companyName,
      jobTitle,
      tags,
      jobDescription,
      applyUrl,
      companyEmail,
      receiveByEmail,
      highlightWithColor,
    } = body

    // ============================================================
    // VALIDATE REQUIRED FIELDS
    // ============================================================
    if (!companyName || !jobTitle || !applyUrl || !companyEmail) {
      return NextResponse.json(
        { error: "Missing required fields" },
        { status: 400 }
      )
    }

    // ============================================================
    // VALIDATE ENVIRONMENT VARIABLES
    // ============================================================
    const stripeSecretKey = process.env.STRIPE_SECRET_KEY
    const stripePriceId = process.env.STRIPE_JOB_POSTING_PRICE_ID
    const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"

    if (!stripeSecretKey) {
      console.error("STRIPE_SECRET_KEY is not configured")
      return NextResponse.json(
        { error: "Stripe is not configured" },
        { status: 500 }
      )
    }

    if (!stripePriceId) {
      console.error("STRIPE_JOB_POSTING_PRICE_ID is not configured")
      return NextResponse.json(
        { error: "Pricing is not configured" },
        { status: 500 }
      )
    }

    // ============================================================
    // INITIALIZE STRIPE
    // ============================================================
    const Stripe = (await import("stripe")).default
    const stripe = new Stripe(stripeSecretKey, {
      apiVersion: "2024-11-20.acacia",
    })

    // ============================================================
    // CALCULATE LINE ITEMS
    // ============================================================
    const lineItems: Array<{
      price?: string
      price_data?: {
        currency: string
        product_data: {
          name: string
          description?: string
        }
        unit_amount: number
      }
      quantity: number
    }> = [
      {
        price: stripePriceId,
        quantity: 1,
      },
    ]

    // Add highlight upgrade if selected
    if (highlightWithColor) {
      lineItems.push({
        price_data: {
          currency: "usd",
          product_data: {
            name: "Highlight with Brand Color",
            description: "Make your listing stand out with a colored background",
          },
          unit_amount: 4900, // $49.00
        },
        quantity: 1,
      })
    }

    // ============================================================
    // CREATE CHECKOUT SESSION
    // ============================================================
    const session = await stripe.checkout.sessions.create({
      payment_method_types: ["card"],
      line_items: lineItems,
      mode: "payment",
      success_url: `${siteUrl}/hire/success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${siteUrl}/hire?canceled=1`,
      customer_email: companyEmail,
      metadata: {
        companyName,
        jobTitle,
        tags,
        applyUrl,
        companyEmail,
        receiveByEmail: receiveByEmail ? "true" : "false",
        highlightWithColor: highlightWithColor ? "true" : "false",
        // Store description separately if it's too long for metadata
        hasDescription: jobDescription ? "true" : "false",
      },
      // Store full description in client_reference_id if needed
      client_reference_id: companyName,
    })

    // ============================================================
    // LOG FOR DEBUGGING (optional - remove in production)
    // ============================================================
    console.log("Checkout session created:", {
      sessionId: session.id,
      companyName,
      jobTitle,
    })

    // ============================================================
    // RETURN CHECKOUT URL
    // ============================================================
    return NextResponse.json({
      url: session.url,
      sessionId: session.id,
    })
  } catch (error) {
    console.error("Error creating checkout session:", error)

    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Failed to create checkout session",
      },
      { status: 500 }
    )
  }
}
