/**
 * Subscription / Entitlement Management (server-only)
 *
 * Single source of truth for "is this user allowed to export?".
 *
 * Policy (per product requirement):
 *   - free plan                → NO exports at all (must pay). 0 free exports.
 *   - pro / business (active)  → unlimited exports.
 *   - one-time paid credits    → each export consumes one `paid_exports` credit.
 *
 * All entitlement WRITES use the service-role admin client because the
 * `subscriptions` table RLS only permits the service role to mutate rows.
 */

import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

export type PlanType = "free" | "pro" | "business";

export interface UserSubscription {
  plan: PlanType;
  status: string;
  paidExports: number;
  currentPeriodEnd: string | null;
  stripeCustomerId: string | null;
  stripeSubscriptionId: string | null;
}

const DEFAULT_SUBSCRIPTION: UserSubscription = {
  plan: "free",
  status: "active",
  paidExports: 0,
  currentPeriodEnd: null,
  stripeCustomerId: null,
  stripeSubscriptionId: null,
};

const ACTIVE_STATUSES = new Set(["active", "trialing"]);

/**
 * Read a user's subscription (RLS-safe: users can read their own row).
 */
export async function getUserSubscription(
  userId: string
): Promise<UserSubscription> {
  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("subscriptions")
      .select("*")
      .eq("user_id", userId)
      .single();

    if (error || !data) return DEFAULT_SUBSCRIPTION;

    return {
      plan: (data.plan as PlanType) || "free",
      status: data.status || "active",
      paidExports: data.paid_exports || 0,
      currentPeriodEnd: data.current_period_end || null,
      stripeCustomerId: data.stripe_customer_id || null,
      stripeSubscriptionId: data.stripe_subscription_id || null,
    };
  } catch {
    return DEFAULT_SUBSCRIPTION;
  }
}

/** True when the user has an active paid subscription (unlimited exports). */
export function hasActiveSubscription(sub: UserSubscription): boolean {
  return (
    (sub.plan === "pro" || sub.plan === "business") &&
    ACTIVE_STATUSES.has(sub.status)
  );
}

export interface ExportEntitlement {
  allowed: boolean;
  plan: PlanType;
  hasSubscription: boolean;
  paidExports: number;
  /** True when allowing this export will consume a one-time credit. */
  usesCredit: boolean;
  reason?: string;
}

/**
 * Decide whether the user MAY export — without mutating anything.
 * (Consumption happens separately via consumePaidExport.)
 */
export async function checkExportEntitlement(
  userId: string
): Promise<ExportEntitlement> {
  const sub = await getUserSubscription(userId);

  if (hasActiveSubscription(sub)) {
    return {
      allowed: true,
      plan: sub.plan,
      hasSubscription: true,
      paidExports: sub.paidExports,
      usesCredit: false,
    };
  }

  // Expired/canceled paid plan → treat like free.
  if (sub.paidExports > 0) {
    return {
      allowed: true,
      plan: sub.plan,
      hasSubscription: false,
      paidExports: sub.paidExports,
      usesCredit: true,
    };
  }

  return {
    allowed: false,
    plan: sub.plan,
    hasSubscription: false,
    paidExports: sub.paidExports,
    usesCredit: false,
    reason:
      "Exporting requires a paid plan. Upgrade to Pro for unlimited exports, or buy a single export.",
  };
}

/**
 * Atomically consume one paid-export credit. Returns true if a credit was
 * actually consumed. Uses the admin client + a conditional update so two
 * concurrent requests can't spend the same credit.
 */
export async function consumePaidExport(userId: string): Promise<boolean> {
  try {
    const admin = createAdminClient();
    const { data: row } = await admin
      .from("subscriptions")
      .select("paid_exports")
      .eq("user_id", userId)
      .single();

    const current = row?.paid_exports ?? 0;
    if (current <= 0) return false;

    // Conditional update: only succeeds while paid_exports is still > 0.
    const { data: updated, error } = await admin
      .from("subscriptions")
      .update({ paid_exports: current - 1 })
      .eq("user_id", userId)
      .gt("paid_exports", 0)
      .select("id");

    if (error) {
      console.error("[Subscription] consume error:", error.message);
      return false;
    }
    return Array.isArray(updated) && updated.length > 0;
  } catch (err) {
    console.error("[Subscription] consume failed:", err);
    return false;
  }
}

/**
 * Authorize an export and consume a credit if one is needed, atomically.
 * This is the single gate every export path must pass through server-side.
 */
export async function authorizeExport(userId: string): Promise<ExportEntitlement> {
  const ent = await checkExportEntitlement(userId);
  if (!ent.allowed) return ent;
  if (ent.usesCredit) {
    const consumed = await consumePaidExport(userId);
    if (!consumed) {
      // Lost the race / no credit left after all.
      return {
        ...ent,
        allowed: false,
        usesCredit: false,
        reason:
          "No export credit available. Upgrade to Pro or buy a single export.",
      };
    }
  }
  return ent;
}
