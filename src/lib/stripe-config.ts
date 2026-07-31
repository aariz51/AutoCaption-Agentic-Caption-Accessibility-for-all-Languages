/**
 * Stripe Configuration
 *
 * Centralizes all Stripe-related constants: product IDs, price IDs,
 * and plan metadata. These correspond to the products created in the
 * Stripe Dashboard under the APEXMART LLC account.
 *
 * ⚠️ Do NOT modify existing product IDs — only add new entries.
 */

// ── Plans ─────────────────────────────────────────────────────────────

export const STRIPE_PLANS = {
  pro: {
    name: "AutoCaption Pro - Video Export",
    productId: "prod_UduY7RaxAT8c0N",
    monthlyPriceId: "price_1TecjZFMlCfG0QEkDa8IdDZx",
    perExportPriceId: "price_1TecjZFMlCfG0QEkVa55lOQU",
    monthlyPrice: 9.99,
    perExportPrice: 4.99,
  },
} as const;

// ── Helpers ───────────────────────────────────────────────────────────

/**
 * Check if a given priceId belongs to our known plans.
 * Prevents users from passing arbitrary price IDs.
 */
export function isValidPriceId(priceId: string): boolean {
  return Object.values(STRIPE_PLANS).some(
    (plan) =>
      plan.monthlyPriceId === priceId || plan.perExportPriceId === priceId
  );
}

/**
 * Determine the checkout mode for a given price ID.
 * Monthly prices → "subscription", per-export prices → "payment".
 */
export function getCheckoutMode(
  priceId: string
): "subscription" | "payment" {
  const isSubscription = Object.values(STRIPE_PLANS).some(
    (plan) => plan.monthlyPriceId === priceId
  );
  return isSubscription ? "subscription" : "payment";
}

/**
 * Get the plan name from a price ID.
 */
export function getPlanFromPriceId(priceId: string): string | null {
  for (const [key, plan] of Object.entries(STRIPE_PLANS)) {
    if (
      plan.monthlyPriceId === priceId ||
      plan.perExportPriceId === priceId
    ) {
      return key;
    }
  }
  return null;
}
