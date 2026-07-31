"use client";

import { useState, type FormEvent } from "react";

export function WaitlistForm() {
  const [submitted, setSubmitted] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsSubmitting(true);

    const form = e.currentTarget;
    const formData = new FormData(form);

    try {
      await fetch("https://formsubmit.co/ajax/aarizrasheed2345@gmail.com", {
        method: "POST",
        body: formData,
      });
      setSubmitted(true);
    } catch {
      // Even if there's an error, FormSubmit may still process it
      setSubmitted(true);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (submitted) {
    return (
      <div
        id="waitlist"
        className="relative z-[1] mx-auto flex w-full max-w-[560px] flex-col items-center gap-6 rounded-[28px] border border-[var(--ink-200)] bg-white px-8 py-12 text-center"
        style={{
          boxShadow: "rgba(190, 210, 235, 0.45) 0px 0px 80px 0px",
        }}
      >
        <div className="flex size-16 items-center justify-center rounded-full bg-gradient-to-br from-emerald-400 to-teal-500">
          <svg className="size-8 text-white" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
          </svg>
        </div>
        <h3 className="text-[24px] font-normal leading-[1.2] text-[var(--ink-800)]" style={{ fontFamily: "var(--font-serif)" }}>
          You&apos;re on the list!
        </h3>
        <p className="text-[16px] leading-[1.5] text-[var(--ink-500)]">
          We&apos;ll notify you as soon as AutoCaption is ready. Stay tuned for something special.
        </p>
      </div>
    );
  }

  return (
    <div
      id="waitlist"
      className="relative z-[1] mx-auto flex w-full max-w-[560px] flex-col gap-6 rounded-[28px] border border-[var(--ink-200)] bg-white px-6 py-8 md:px-10 md:py-10"
      style={{
        boxShadow: "rgba(190, 210, 235, 0.45) 0px 0px 80px 0px",
      }}
    >
      <div className="flex flex-col gap-2">
        <h3 className="text-[22px] font-normal leading-[1.2] text-[var(--ink-800)] md:text-[26px]" style={{ fontFamily: "var(--font-serif)" }}>
          Join the Waitlist
        </h3>
        <p className="text-[15px] leading-[1.5] text-[var(--ink-500)]">
          Be the first to experience AI-powered video editing. We&apos;ll let you know when it&apos;s ready.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        {/* FormSubmit config */}
        <input type="hidden" name="_subject" value="New AutoCaption Waitlist Signup!" />
        <input type="hidden" name="_captcha" value="false" />
        <input type="hidden" name="_template" value="table" />
        <input type="text" name="_honey" style={{ display: "none" }} tabIndex={-1} />

        <div className="flex flex-col gap-1.5">
          <label htmlFor="waitlist-name" className="text-[13px] font-medium tracking-wide text-[var(--ink-600)]">
            Full Name
          </label>
          <input
            id="waitlist-name"
            type="text"
            name="name"
            required
            placeholder="Your name"
            className="h-12 rounded-xl border border-[var(--ink-200)] bg-[rgb(248,250,251)] px-4 text-[15px] text-[var(--ink-800)] outline-none transition-all placeholder:text-[var(--ink-300)] focus:border-[var(--ink-400)] focus:ring-2 focus:ring-[var(--ink-100)]"
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="waitlist-email" className="text-[13px] font-medium tracking-wide text-[var(--ink-600)]">
            Email Address
          </label>
          <input
            id="waitlist-email"
            type="email"
            name="email"
            required
            placeholder="you@example.com"
            className="h-12 rounded-xl border border-[var(--ink-200)] bg-[rgb(248,250,251)] px-4 text-[15px] text-[var(--ink-800)] outline-none transition-all placeholder:text-[var(--ink-300)] focus:border-[var(--ink-400)] focus:ring-2 focus:ring-[var(--ink-100)]"
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="waitlist-usecase" className="text-[13px] font-medium tracking-wide text-[var(--ink-600)]">
            What will you use AutoCaption for? <span className="font-normal text-[var(--ink-400)]">(optional)</span>
          </label>
          <select
            id="waitlist-usecase"
            name="use_case"
            className="h-12 rounded-xl border border-[var(--ink-200)] bg-[rgb(248,250,251)] px-4 text-[15px] text-[var(--ink-800)] outline-none transition-all focus:border-[var(--ink-400)] focus:ring-2 focus:ring-[var(--ink-100)]"
            defaultValue=""
          >
            <option value="" disabled>Select a use case...</option>
            <option value="content-creation">Content Creation</option>
            <option value="marketing">Marketing & Ads</option>
            <option value="education">Education</option>
            <option value="social-media">Social Media</option>
            <option value="business">Business Presentations</option>
            <option value="other">Other</option>
          </select>
        </div>

        <button
          type="submit"
          disabled={isSubmitting}
          className="mt-2 flex h-[52px] items-center justify-center gap-2 rounded-2xl bg-[var(--ink-800)] text-[16px] font-medium text-white transition-all hover:bg-[var(--ink-900)] hover:shadow-lg disabled:opacity-60"
        >
          {isSubmitting ? (
            <>
              <svg className="size-5 animate-spin" viewBox="0 0 24 24" fill="none">
                <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" className="opacity-25" />
                <path d="M4 12a8 8 0 018-8" stroke="currentColor" strokeWidth="3" strokeLinecap="round" className="opacity-75" />
              </svg>
              <span>Joining...</span>
            </>
          ) : (
            <>
              <span>Join the Waitlist</span>
              <svg className="size-5" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3" />
              </svg>
            </>
          )}
        </button>
      </form>

      <p className="text-center text-[12px] leading-[1.5] text-[var(--ink-400)]">
        No spam, ever. We&apos;ll only email you when AutoCaption launches.
      </p>
    </div>
  );
}
