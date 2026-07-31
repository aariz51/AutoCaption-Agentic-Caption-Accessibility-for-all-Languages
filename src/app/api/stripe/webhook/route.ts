/**
 * POST /api/stripe/webhook
 *
 * Handles Stripe webhook events to update subscription status in Supabase.
 * Verifies webhook signatures using the Stripe SDK for security.
 *
 * Events handled:
 * - checkout.session.completed → Create/update subscription + track export
 * - customer.subscription.updated → Update plan/status
 * - customer.subscription.deleted → Mark as cancelled
 * - invoice.payment_succeeded → Log successful payment
 * - invoice.payment_failed → Mark subscription issue
 */

import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import Stripe from "stripe";

// Disable body parsing — Stripe needs the raw body for signature verification
export const runtime = "nodejs";

// Use admin client for webhook (no user auth context)
function getAdminSupabase() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY!;
  return createClient(url, key);
}

function getStripeInstance() {
  return new Stripe(process.env.STRIPE_SECRET_KEY!, {
    apiVersion: "2026-05-27.dahlia",
  });
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.text();
    const sig = request.headers.get("stripe-signature");

    if (!sig) {
      return NextResponse.json(
        { error: "Missing Stripe signature" },
        { status: 400 }
      );
    }

    // ── Verify webhook signature ──────────────────────────────────
    const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
    let event: Stripe.Event;

    if (webhookSecret) {
      try {
        const stripe = getStripeInstance();
        event = stripe.webhooks.constructEvent(body, sig, webhookSecret);
      } catch (err) {
        const message =
          err instanceof Error ? err.message : "Verification failed";
        console.error(`[Stripe Webhook] Signature verification failed: ${message}`);
        return NextResponse.json(
          { error: `Webhook signature verification failed: ${message}` },
          { status: 400 }
        );
      }
    } else {
      // Fallback: parse without verification (dev only)
      console.warn(
        "[Stripe Webhook] No STRIPE_WEBHOOK_SECRET set — skipping signature verification"
      );
      event = JSON.parse(body) as Stripe.Event;
    }

    console.log(`[Stripe Webhook] ✓ Event: ${event.type} (${event.id})`);

    const supabase = getAdminSupabase();

    // ── Route events ─────────────────────────────────────────────
    switch (event.type) {
      // ── Checkout completed ──────────────────────────────────────
      case "checkout.session.completed": {
        const session = event.data.object as Stripe.Checkout.Session;
        const userId = session.metadata?.user_id;
        const plan = session.metadata?.plan || "pro";
        const customerId = session.customer as string;
        const subscriptionId = session.subscription as string | null;
        const mode = session.mode; // 'subscription' or 'payment'

        if (!userId) {
          console.error("[Stripe Webhook] No user_id in session metadata");
          break;
        }

        if (mode === "subscription" && subscriptionId) {
          // Monthly subscription: upsert subscription record
          const { error } = await supabase.from("subscriptions").upsert(
            {
              user_id: userId,
              stripe_customer_id: customerId,
              stripe_subscription_id: subscriptionId,
              plan,
              status: "active",
            },
            { onConflict: "user_id" }
          );

          if (error) {
            console.error("[Stripe Webhook] Subscription upsert error:", error);
          } else {
            console.log(
              `[Stripe Webhook] ✓ User ${userId} subscribed to ${plan}`
            );
          }
        } else if (mode === "payment") {
          // One-time per-export payment: mark as paid export
          // First check if user has a subscription row
          const { data: existing } = await supabase
            .from("subscriptions")
            .select("id, paid_exports")
            .eq("user_id", userId)
            .single();

          if (existing) {
            await supabase
              .from("subscriptions")
              .update({
                stripe_customer_id: customerId,
                paid_exports: (existing.paid_exports || 0) + 1,
              })
              .eq("user_id", userId);
          } else {
            await supabase.from("subscriptions").insert({
              user_id: userId,
              stripe_customer_id: customerId,
              plan: "free",
              status: "active",
              paid_exports: 1,
            });
          }

          console.log(
            `[Stripe Webhook] ✓ User ${userId} purchased single export`
          );
        }
        break;
      }

      // ── Subscription updated ────────────────────────────────────
      case "customer.subscription.updated": {
        const sub = event.data.object as Stripe.Subscription;
        const rawSub = event.data.object as unknown as Record<string, unknown>;
        const status = sub.status;

        const updateData: Record<string, unknown> = { status };
        // current_period_end may be on items in newer API versions
        if (typeof rawSub.current_period_end === 'number') {
          updateData.current_period_end = new Date(
            (rawSub.current_period_end as number) * 1000
          ).toISOString();
        }

        const { error } = await supabase
          .from("subscriptions")
          .update(updateData)
          .eq("stripe_subscription_id", sub.id);

        if (error) {
          console.error("[Stripe Webhook] Subscription update error:", error);
        } else {
          console.log(
            `[Stripe Webhook] ✓ Subscription ${sub.id} updated to ${status}`
          );
        }
        break;
      }

      // ── Subscription cancelled ──────────────────────────────────
      case "customer.subscription.deleted": {
        const sub = event.data.object as Stripe.Subscription;

        const { error } = await supabase
          .from("subscriptions")
          .update({ status: "canceled", plan: "free" })
          .eq("stripe_subscription_id", sub.id);

        if (error) {
          console.error("[Stripe Webhook] Subscription delete error:", error);
        } else {
          console.log(
            `[Stripe Webhook] ✓ Subscription ${sub.id} cancelled`
          );
        }
        break;
      }

      // ── Invoice payment succeeded ───────────────────────────────
      case "invoice.payment_succeeded": {
        const invoice = event.data.object as Stripe.Invoice;
        console.log(
          `[Stripe Webhook] ✓ Invoice ${invoice.id} paid — $${
            (invoice.amount_paid || 0) / 100
          }`
        );
        break;
      }

      // ── Invoice payment failed ──────────────────────────────────
      case "invoice.payment_failed": {
        const invoice = event.data.object as Stripe.Invoice;
        const rawInvoice = event.data.object as unknown as Record<string, unknown>;
        const subId = (rawInvoice.subscription as string) || null;
        if (subId) {
          await supabase
            .from("subscriptions")
            .update({ status: "past_due" })
            .eq("stripe_subscription_id", subId);
        }
        console.warn(
          `[Stripe Webhook] ⚠ Invoice ${invoice.id} payment failed`
        );
        break;
      }

      default:
        console.log(`[Stripe Webhook] Unhandled event: ${event.type}`);
    }

    return NextResponse.json({ received: true });
  } catch (error) {
    console.error("[Stripe Webhook] Error:", error);
    return NextResponse.json(
      { error: "Webhook processing failed" },
      { status: 500 }
    );
  }
}
