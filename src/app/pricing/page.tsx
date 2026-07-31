"use client";

import { useState, useCallback } from "react";
import { SiteHeader } from "@/components/SiteHeader";
import { PageBackground } from "@/components/PageBackground";
import { CaptionGuideLinks } from "@/components/CaptionGuideLinks";
import { STRIPE_PLANS } from "@/lib/stripe-config";
import { SITE_NAME, SITE_URL } from "@/lib/site";
import Link from "next/link";

const PLANS = [
  {
    id: "free",
    name: "Free",
    price: "$0",
    period: "forever",
    description: "Try it out — no credit card required",
    cta: "Get Started Free",
    ctaVariant: "outline" as const,
    features: [
      { text: "Unlimited caption generation", included: true },
      { text: "Preview & edit captions", included: true },
      { text: "1 free export", included: true },
      { text: "5 basic presets", included: true },
      { text: "AutoCaption watermark", included: true },
      { text: "10 min max video length", included: true },
      { text: "All presets & custom styles", included: false },
      { text: "No watermark", included: false },
      { text: "Priority processing", included: false },
    ],
  },
  {
    id: "pro",
    name: "Pro",
    price: "$9.99",
    period: "/month",
    description: "For creators who need more",
    cta: "Upgrade to Pro",
    ctaVariant: "primary" as const,
    popular: true,
    stripePriceId: STRIPE_PLANS.pro.monthlyPriceId,
    features: [
      { text: "Unlimited caption generation", included: true },
      { text: "Preview & edit captions", included: true },
      { text: "Unlimited exports", included: true },
      { text: "All presets", included: true },
      { text: "No watermark", included: true },
      { text: "60 min max video length", included: true },
      { text: "Priority processing", included: true },
      { text: "Email support", included: true },
      { text: "Custom styles", included: false },
    ],
  },
  {
    id: "business",
    name: "Business",
    price: "$24.99",
    period: "/month",
    description: "For teams & agencies",
    cta: "Start Business Plan",
    ctaVariant: "outline" as const,
    features: [
      { text: "Unlimited caption generation", included: true },
      { text: "Preview & edit captions", included: true },
      { text: "Unlimited exports", included: true },
      { text: "All presets + custom styles", included: true },
      { text: "No watermark", included: true },
      { text: "Unlimited video length", included: true },
      { text: "Priority processing", included: true },
      { text: "Priority support", included: true },
      { text: "API access (coming soon)", included: true },
    ],
  },
];

const pricingFaqItems = [
  {
    q: "Can I try it for free?",
    a: "Yes! Create an account and generate unlimited captions for free. You get 1 free export to try the full experience.",
  },
  {
    q: "What happens after my free export?",
    a: "You can still generate and preview captions, but exporting (SRT/VTT download) requires a Pro or Business plan.",
  },
  {
    q: "Can I cancel anytime?",
    a: "Absolutely. Cancel anytime from your account settings. Your plan remains active until the end of the billing period.",
  },
  {
    q: "What languages are supported?",
    a: "AutoCaption supports 40+ target languages including English, Hindi, Arabic, Spanish, French, German, and many more. AI auto-detects the spoken language.",
  },
];

function PricingStructuredData() {
  const data = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: pricingFaqItems.map((item) => ({
      "@type": "Question",
      name: item.q,
      acceptedAnswer: {
        "@type": "Answer",
        text: item.a,
      },
    })),
    about: {
      "@type": "SoftwareApplication",
      name: SITE_NAME,
      url: `${SITE_URL}/caption`,
      applicationCategory: "MultimediaApplication",
      applicationSubCategory: "Captioning Software",
    },
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data) }}
    />
  );
}

export default function PricingPage() {
  const [billingCycle, setBillingCycle] = useState<"monthly" | "yearly">(
    "monthly"
  );
  const [loadingPlan, setLoadingPlan] = useState<string | null>(null);

  const getPrice = (plan: (typeof PLANS)[0]) => {
    if (plan.id === "free") return "$0";
    if (billingCycle === "yearly") {
      const monthly = parseFloat(plan.price.replace("$", ""));
      const yearly = Math.round(monthly * 10 * 100) / 100; // 2 months free
      const monthlyEquiv = (yearly / 12).toFixed(2);
      return `$${monthlyEquiv}`;
    }
    return plan.price;
  };

  const getPeriod = (plan: (typeof PLANS)[0]) => {
    if (plan.id === "free") return "forever";
    return billingCycle === "yearly" ? "/mo (billed yearly)" : "/month";
  };

  // ── Handle paid plan checkout ────────────────────────────────────
  const handleCheckout = useCallback(
    async (plan: (typeof PLANS)[0]) => {
      if (plan.id === "free") {
        window.location.href = "/caption";
        return;
      }

      // Get the price ID
      const priceId =
        "stripePriceId" in plan
          ? (plan as typeof PLANS[1]).stripePriceId
          : STRIPE_PLANS.pro.monthlyPriceId;

      setLoadingPlan(plan.id);

      try {
        const response = await fetch("/api/stripe/checkout", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ priceId }),
        });

        const data = await response.json();

        if (!response.ok) {
          if (response.status === 401) {
            // Not logged in — redirect to sign-in with return URL
            window.location.href = `/sign-in?redirect=/pricing`;
            return;
          }
          throw new Error(data.error || "Checkout failed");
        }

        if (data.url) {
          // Redirect to Stripe Checkout
          window.location.href = data.url;
        } else {
          throw new Error("No checkout URL returned");
        }
      } catch (err) {
        console.error("[Pricing] Checkout error:", err);
        alert(
          err instanceof Error
            ? err.message
            : "Something went wrong. Please try again."
        );
      } finally {
        setLoadingPlan(null);
      }
    },
    []
  );

  return (
    <>
      <PricingStructuredData />
      <SiteHeader />
      <main
        className="relative min-h-screen"
        style={{ backgroundColor: "var(--surface-page)" }}
      >
        <PageBackground />

        <div className="relative mx-auto max-w-[1100px] px-4 pb-20 pt-[120px] md:pt-[140px]">
          {/* Header */}
          <div className="mb-12 text-center">
            <h1 className="font-serif text-[36px] leading-[1.15] tracking-[-0.015em] text-[var(--ink-800)] md:text-[52px]">
              Simple, transparent pricing
            </h1>
            <p className="mx-auto mt-4 max-w-[520px] text-[16px] leading-[1.6] text-[var(--ink-500)]">
              Start free. Upgrade when you need unlimited exports and
              professional features.
            </p>

            {/* Billing Toggle */}
            <div className="mt-8 inline-flex items-center gap-3 rounded-full border border-[var(--ink-200)] bg-white px-2 py-1.5">
              <button
                onClick={() => setBillingCycle("monthly")}
                className={`rounded-full px-5 py-2 text-[13px] font-medium transition-all ${
                  billingCycle === "monthly"
                    ? "bg-[var(--ink-800)] text-white shadow-md"
                    : "text-[var(--ink-500)] hover:text-[var(--ink-700)]"
                }`}
              >
                Monthly
              </button>
              <button
                onClick={() => setBillingCycle("yearly")}
                className={`flex items-center gap-2 rounded-full px-5 py-2 text-[13px] font-medium transition-all ${
                  billingCycle === "yearly"
                    ? "bg-[var(--ink-800)] text-white shadow-md"
                    : "text-[var(--ink-500)] hover:text-[var(--ink-700)]"
                }`}
              >
                Yearly
                <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                  SAVE 17%
                </span>
              </button>
            </div>
          </div>

          {/* Pricing Cards */}
          <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
            {PLANS.map((plan) => (
              <div
                key={plan.id}
                className={`relative flex flex-col rounded-[24px] border bg-white p-6 transition-all hover:shadow-xl ${
                  plan.popular
                    ? "border-emerald-400 shadow-lg shadow-emerald-100/50"
                    : "border-[var(--ink-200)]"
                }`}
                style={{
                  boxShadow: plan.popular
                    ? "rgba(16, 185, 129, 0.15) 0px 0px 80px 0px"
                    : "rgba(190, 210, 235, 0.3) 0px 0px 60px 0px",
                }}
              >
                {plan.popular && (
                  <div className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-emerald-500 px-4 py-1 text-[11px] font-bold text-white shadow-md">
                    MOST POPULAR
                  </div>
                )}

                <div className="mb-6">
                  <h3 className="text-[18px] font-medium text-[var(--ink-800)]" style={{ fontFamily: "var(--font-sans)" }}>
                    {plan.name}
                  </h3>
                  <p className="mt-1 text-[13px] text-[var(--ink-400)]">
                    {plan.description}
                  </p>
                </div>

                <div className="mb-6 flex items-baseline gap-1">
                  <span className="text-[42px] font-bold tracking-tight text-[var(--ink-800)]" style={{ fontFamily: "var(--font-sans)" }}>
                    {getPrice(plan)}
                  </span>
                  <span className="text-[14px] text-[var(--ink-400)]">
                    {getPeriod(plan)}
                  </span>
                </div>

                {/* CTA Button — Free uses Link, Paid uses button for checkout */}
                {plan.id === "free" ? (
                  <Link
                    href="/caption"
                    className="mb-6 flex h-[48px] items-center justify-center rounded-xl border border-[var(--ink-200)] text-[14px] font-semibold text-[var(--ink-700)] transition-all hover:bg-[var(--ink-50)]"
                  >
                    {plan.cta}
                  </Link>
                ) : (
                  <button
                    onClick={() => handleCheckout(plan)}
                    disabled={loadingPlan === plan.id}
                    className={`mb-6 flex h-[48px] items-center justify-center rounded-xl text-[14px] font-semibold transition-all disabled:opacity-70 ${
                      plan.ctaVariant === "primary"
                        ? "bg-emerald-500 text-white hover:bg-emerald-600 shadow-md shadow-emerald-500/20 hover:shadow-lg"
                        : "border border-[var(--ink-200)] text-[var(--ink-700)] hover:bg-[var(--ink-50)]"
                    }`}
                  >
                    {loadingPlan === plan.id ? (
                      <div className="flex items-center gap-2">
                        <div className="size-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                        Redirecting...
                      </div>
                    ) : (
                      plan.cta
                    )}
                  </button>
                )}

                <ul className="flex flex-col gap-3">
                  {plan.features.map((feature, i) => (
                    <li key={i} className="flex items-start gap-2.5">
                      {feature.included ? (
                        <svg
                          className="mt-0.5 size-4 flex-shrink-0 text-emerald-500"
                          fill="none"
                          viewBox="0 0 24 24"
                          strokeWidth={2.5}
                          stroke="currentColor"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            d="m4.5 12.75 6 6 9-13.5"
                          />
                        </svg>
                      ) : (
                        <svg
                          className="mt-0.5 size-4 flex-shrink-0 text-[var(--ink-300)]"
                          fill="none"
                          viewBox="0 0 24 24"
                          strokeWidth={2}
                          stroke="currentColor"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            d="M6 18 18 6M6 6l12 12"
                          />
                        </svg>
                      )}
                      <span
                        className={`text-[13px] leading-[1.4] ${
                          feature.included
                            ? "text-[var(--ink-600)]"
                            : "text-[var(--ink-300)]"
                        }`}
                      >
                        {feature.text}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>

          {/* FAQ */}
          <div className="mt-20 text-center">
            <h2 className="font-serif text-[28px] text-[var(--ink-800)]">
              Frequently asked questions
            </h2>
            <div className="mx-auto mt-8 max-w-[640px] text-left">
              {pricingFaqItems.map((faq, i) => (
                <div
                  key={i}
                  className="border-b border-[var(--ink-100)] py-5"
                >
                  <h3
                    className="text-[15px] font-medium text-[var(--ink-800)]"
                    style={{ fontFamily: "var(--font-sans)" }}
                  >
                    {faq.q}
                  </h3>
                  <p className="mt-2 text-[14px] leading-[1.6] text-[var(--ink-500)]">
                    {faq.a}
                  </p>
                </div>
              ))}
            </div>
          </div>

          <CaptionGuideLinks />
        </div>
      </main>
    </>
  );
}
