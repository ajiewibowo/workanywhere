// Stripe webhook endpoint
// Light implementation: marks pending_job_posts as "paid" on checkout.session.completed

import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase-client";

// Force Node.js runtime for Stripe SDK compatibility
export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  try {
    // ============================================================
    // GET STRIPE SIGNATURE FROM HEADERS
    // ============================================================
    const sig = request.headers.get("stripe-signature");

    if (!sig) {
      return new NextResponse("Webhook signature missing", { status: 400 });
    }

    // ============================================================
    // READ RAW BODY AS STRING
    // ============================================================
    const rawBody = await request.text();

    // ============================================================
    // INITIALIZE STRIPE
    // ============================================================
    const Stripe = (await import("stripe")).default;
    const stripeSecretKey = process.env.STRIPE_SECRET_KEY;
    const endpointSecret = process.env.STRIPE_WEBHOOK_SECRET;

    if (!stripeSecretKey) {
      console.error("STRIPE_SECRET_KEY is not configured");
      return new NextResponse("Stripe is not configured", { status: 500 });
    }

    if (!endpointSecret) {
      console.error("STRIPE_WEBHOOK_SECRET is not configured");
      return new NextResponse("Webhook secret is not configured", { status: 500 });
    }

    const stripe = new Stripe(stripeSecretKey, {
      apiVersion: "2025-10-29.clover",
    });

    // ============================================================
    // VERIFY WEBHOOK SIGNATURE
    // ============================================================
    let event;

    try {
      event = stripe.webhooks.constructEvent(rawBody, sig, endpointSecret);
    } catch (err: any) {
      console.error("❌ Error verifying Stripe webhook:", err.message);
      return new NextResponse(`Webhook Error: ${err.message}`, { status: 400 });
    }

    // ============================================================
    // HANDLE checkout.session.completed EVENT
    // ============================================================
    if (event.type === "checkout.session.completed") {
      const session = event.data.object as Stripe.Checkout.Session;

      const stripeSessionId = session.id;
      const jobPostId = session.metadata?.job_post_id;

      // Initialize Supabase admin client
      const supabase = getSupabaseAdmin();

      try {
        if (jobPostId) {
          // Update by job_post_id (preferred method)
          const { error } = await supabase
            .from("pending_job_posts")
            .update({
              stripe_payment_status: "paid",
              stripe_session_id: stripeSessionId,
            })
            .eq("id", jobPostId);

          if (error) {
            console.error("❌ Error updating pending_job_posts by job_post_id:", error);
          } else {
            console.log("✅ Updated pending_job_posts to paid:", {
              jobPostId,
              stripeSessionId,
            });
          }
        } else {
          // Fallback: update by stripe_session_id if job_post_id not found
          const { error } = await supabase
            .from("pending_job_posts")
            .update({
              stripe_payment_status: "paid",
            })
            .eq("stripe_session_id", stripeSessionId);

          if (error) {
            console.error("❌ Error updating pending_job_posts by stripe_session_id:", error);
          } else {
            console.log("✅ Updated pending_job_posts to paid (fallback):", {
              stripeSessionId,
            });
          }
        }
      } catch (error) {
        console.error("❌ Error updating pending_job_posts:", error);
      }
    }

    // ============================================================
    // RETURN SUCCESS RESPONSE
    // ============================================================
    return new NextResponse("OK", { status: 200 });
  } catch (error) {
    console.error("❌ Error processing webhook:", error);
    return new NextResponse(
      error instanceof Error ? error.message : "Webhook processing failed",
      { status: 500 }
    );
  }
}

