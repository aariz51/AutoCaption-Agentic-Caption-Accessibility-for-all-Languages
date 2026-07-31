/**
 * POST /api/stripe/checkout
 *
 * Creates a Stripe Checkout session for:
 *  - Monthly subscription ($9.99/mo)
 *  - Per-export one-time payment ($4.99)
 *
 * Redirects the user to Stripe's hosted checkout page.
 */

import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getStripe } from "@/lib/stripe-server";
import {
  isValidPriceId,
  getCheckoutMode,
  getPlanFromPriceId,
} from "@/lib/stripe-config";

export async function POST(request: NextRequest) {
  try {
    // ── Auth check ─────────────────────────────────────────────────
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json(
        { error: "Authentication required" },
        { status: 401 }
      );
    }

    // ── Parse request ──────────────────────────────────────────────
    const { priceId } = (await request.json()) as { priceId: string };

    if (!priceId || !isValidPriceId(priceId)) {
      return NextResponse.json(
        { error: "Invalid or missing price ID" },
        { status: 400 }
      );
    }

    const mode = getCheckoutMode(priceId);
    const plan = getPlanFromPriceId(priceId) || "pro";
    const siteUrl =
      process.env.NEXT_PUBLIC_SITE_URL || "https://autocaption.app";

    // ── Create Stripe Checkout Session ──────────────────────────────
    const stripe = getStripe();

    // Check if user already has a Stripe customer ID
    const { data: existingSub } = await supabase
      .from("subscriptions")
      .select("stripe_customer_id")
      .eq("user_id", user.id)
      .single();

    const sessionParams: Record<string, unknown> = {
      line_items: [{ price: priceId, quantity: 1 }],
      mode,
      success_url: `${siteUrl}/caption?payment=success&session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${siteUrl}/caption?payment=cancelled`,
      metadata: {
        user_id: user.id,
        plan,
        price_id: priceId,
      },
    };

    // Set customer email or existing customer
    if (existingSub?.stripe_customer_id) {
      sessionParams.customer = existingSub.stripe_customer_id;
    } else {
      sessionParams.customer_email = user.email || undefined;
    }

    // Allow promotion codes for marketing
    sessionParams.allow_promotion_codes = true;

    const session = await stripe.checkout.sessions.create(
      sessionParams as Parameters<typeof stripe.checkout.sessions.create>[0]
    );

    return NextResponse.json({ url: session.url });
  } catch (error) {
    console.error("[Stripe Checkout] Error:", error);
    return NextResponse.json(
      { error: "Checkout failed" },
      { status: 500 }
    );
  }
}
