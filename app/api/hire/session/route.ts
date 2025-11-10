import { NextRequest, NextResponse } from "next/server"

// ============================================================
// DEBUG ENDPOINT: Stripe Checkout Session Viewer
// Allows manual inspection of job metadata after payment
// Usage: /api/hire/session?id=cs_test_xxxxx
// ============================================================

// Force Node.js runtime for Stripe SDK compatibility
export const runtime = "nodejs"

export async function GET(request: NextRequest) {
  try {
    // ============================================================
    // EXTRACT SESSION ID FROM QUERY PARAMS
    // ============================================================
    const { searchParams } = new URL(request.url)
    const sessionId = searchParams.get("id")

    // ============================================================
    // VALIDATE SESSION ID
    // ============================================================
    if (!sessionId) {
      return NextResponse.json(
        { error: "Missing session ID. Use ?id=cs_test_xxxxx" },
        { status: 400 }
      )
    }

    // Validate session ID format (should start with cs_test_ or cs_live_)
    if (!sessionId.startsWith("cs_test_") && !sessionId.startsWith("cs_live_")) {
      return NextResponse.json(
        { error: "Invalid session ID format. Must start with cs_test_ or cs_live_" },
        { status: 400 }
      )
    }

    // ============================================================
    // VALIDATE ENVIRONMENT VARIABLES
    // ============================================================
    const stripeSecretKey = process.env.STRIPE_SECRET_KEY

    if (!stripeSecretKey) {
      console.error("STRIPE_SECRET_KEY is not configured")
      return NextResponse.json(
        { error: "Stripe is not configured" },
        { status: 500 }
      )
    }

    // ============================================================
    // INITIALIZE STRIPE
    // ============================================================
    const Stripe = (await import("stripe")).default
    const stripe = new Stripe(stripeSecretKey, {
      apiVersion: "2025-10-29.clover",
    })

    // ============================================================
    // RETRIEVE CHECKOUT SESSION
    // ============================================================
    const session = await stripe.checkout.sessions.retrieve(sessionId, {
      expand: ["line_items", "customer", "payment_intent"],
    })

    // ============================================================
    // FORMAT RESPONSE WITH RELEVANT DATA
    // ============================================================
    const response = {
      id: session.id,
      status: session.status,
      payment_status: session.payment_status,
      amount_total: session.amount_total,
      currency: session.currency,
      customer_email: session.customer_email,
      created: session.created,
      metadata: session.metadata,
      line_items: session.line_items?.data.map((item) => ({
        description: item.description,
        amount_total: item.amount_total,
        currency: item.currency,
        quantity: item.quantity,
      })),
      payment_intent: session.payment_intent
        ? {
            id: typeof session.payment_intent === "string"
              ? session.payment_intent
              : session.payment_intent.id,
            status: typeof session.payment_intent === "object"
              ? session.payment_intent.status
              : undefined,
          }
        : null,
      success_url: session.success_url,
      cancel_url: session.cancel_url,
      client_reference_id: session.client_reference_id,
    }

    // ============================================================
    // LOG FOR DEBUGGING
    // ============================================================
    console.log("Session retrieved:", {
      sessionId: session.id,
      paymentStatus: session.payment_status,
      companyName: session.metadata?.companyName,
      jobTitle: session.metadata?.jobTitle,
    })

    // ============================================================
    // RETURN SESSION DATA
    // ============================================================
    return NextResponse.json(response, { status: 200 })
  } catch (error) {
    console.error("Error retrieving checkout session:", error)

    // Handle Stripe-specific errors
    if (error && typeof error === "object" && "type" in error) {
      const stripeError = error as { type: string; message: string }

      if (stripeError.type === "StripeInvalidRequestError") {
        return NextResponse.json(
          { error: "Session not found or invalid session ID" },
          { status: 404 }
        )
      }
    }

    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Failed to retrieve checkout session",
      },
      { status: 500 }
    )
  }
}
