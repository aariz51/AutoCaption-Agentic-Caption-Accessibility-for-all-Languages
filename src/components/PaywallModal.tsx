"use client";

import { useState } from "react";
import { STRIPE_PLANS } from "@/lib/stripe-config";

interface PaywallModalProps {
  open: boolean;
  onClose: () => void;
  /** Optional message shown under the title (e.g. the server's reason). */
  message?: string;
}

/**
 * Upgrade paywall shown when a free user tries to export. Starts a Stripe
 * Checkout session for either the monthly Pro plan or a single paid export.
 * All enforcement is server-side — this is only the purchase entry point.
 */
export function PaywallModal({ open, onClose, message }: PaywallModalProps) {
  const [loading, setLoading] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  const startCheckout = async (priceId: string, key: string) => {
    setLoading(key);
    setError(null);
    try {
      const res = await fetch("/api/stripe/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ priceId }),
      });
      const data = await res.json();
      if (!res.ok || !data.url) {
        throw new Error(data.error || "Could not start checkout");
      }
      window.location.href = data.url;
    } catch (err) {
      setError(err instanceof Error ? err.message : "Checkout failed");
      setLoading(null);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[1000] flex items-center justify-center p-4"
      style={{ background: "rgba(0,0,0,0.6)", backdropFilter: "blur(4px)" }}
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-[440px] rounded-2xl bg-white p-7 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          onClick={onClose}
          aria-label="Close"
          className="absolute right-4 top-4 text-gray-400 transition-colors hover:text-gray-700"
        >
          <svg className="size-5" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" d="M6 18 18 6M6 6l12 12" />
          </svg>
        </button>

        <div className="mb-1 flex size-12 items-center justify-center rounded-full bg-gradient-to-br from-violet-500 to-indigo-600">
          <svg className="size-6 text-white" fill="none" viewBox="0 0 24 24" strokeWidth={1.8} stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 10.5V6.75a4.5 4.5 0 1 0-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 0 0 2.25-2.25v-6.75a2.25 2.25 0 0 0-2.25-2.25H6.75a2.25 2.25 0 0 0-2.25 2.25v6.75a2.25 2.25 0 0 0 2.25 2.25Z" />
          </svg>
        </div>

        <h2 className="mt-4 text-[22px] font-semibold text-gray-900">
          Upgrade to export
        </h2>
        <p className="mt-1.5 text-[14px] leading-relaxed text-gray-500">
          {message ||
            "Exporting your captioned video requires a paid plan. Choose an option below to unlock exports."}
        </p>

        {error && (
          <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-[13px] text-red-600">
            {error}
          </p>
        )}

        <div className="mt-5 flex flex-col gap-3">
          {/* Pro monthly */}
          <button
            onClick={() => startCheckout(STRIPE_PLANS.pro.monthlyPriceId, "pro")}
            disabled={loading !== null}
            className="flex items-center justify-between rounded-xl bg-gray-900 px-5 py-4 text-left text-white transition-all hover:bg-gray-800 disabled:opacity-60"
          >
            <div>
              <div className="flex items-center gap-2 text-[15px] font-semibold">
                Pro — Unlimited exports
                <span className="rounded bg-violet-500 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide">
                  Best value
                </span>
              </div>
              <div className="mt-0.5 text-[12px] text-white/60">
                Cancel anytime
              </div>
            </div>
            <div className="text-right">
              <div className="text-[16px] font-bold">${STRIPE_PLANS.pro.monthlyPrice}</div>
              <div className="text-[11px] text-white/60">/month</div>
            </div>
          </button>

          {/* Single export */}
          <button
            onClick={() => startCheckout(STRIPE_PLANS.pro.perExportPriceId, "single")}
            disabled={loading !== null}
            className="flex items-center justify-between rounded-xl border border-gray-200 px-5 py-4 text-left text-gray-800 transition-all hover:border-gray-400 hover:bg-gray-50 disabled:opacity-60"
          >
            <div>
              <div className="text-[15px] font-semibold">Single export</div>
              <div className="mt-0.5 text-[12px] text-gray-400">
                One-time — export this video once
              </div>
            </div>
            <div className="text-right">
              <div className="text-[16px] font-bold">${STRIPE_PLANS.pro.perExportPrice}</div>
              <div className="text-[11px] text-gray-400">once</div>
            </div>
          </button>
        </div>

        {loading && (
          <div className="mt-4 flex items-center justify-center gap-2 text-[13px] text-gray-500">
            <span className="size-4 animate-spin rounded-full border-2 border-gray-200 border-t-gray-700" />
            Redirecting to secure checkout…
          </div>
        )}
      </div>
    </div>
  );
}
