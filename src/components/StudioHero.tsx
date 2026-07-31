import { StyleCarousel } from "@/components/StyleCarousel";
import Link from "next/link";

export function StudioHero() {
  return (
    <section className="relative w-full">
      <div className="mx-auto max-w-[705px] px-4 pt-[120px] md:pt-[207px] text-center">
        <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50/80 px-4 py-1.5 text-[13px] font-medium tracking-wide text-emerald-700 backdrop-blur-sm" style={{ boxShadow: "rgba(0, 0, 0, 0.04) 0px 2px 8px 0px" }}>
          <span className="relative flex size-2">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75"></span>
            <span className="relative inline-flex size-2 rounded-full bg-emerald-500"></span>
          </span>
          Now Live — Try It Free
        </div>
        <h1
          className="font-serif text-[32px] leading-[1.35] tracking-[-0.015em] text-[var(--ink-800)] md:text-[48px] md:leading-[1.41]"
        >
          AutoCaption.app AI caption generator for video.
        </h1>
        <p className="mx-auto mt-4 max-w-[520px] text-[17px] leading-[1.5] text-[var(--ink-500)]">
          AutoCaption.app lets you upload a video and generate timestamped captions in 40+ languages —{` `}
          <Link href="/roman-urdu-caption-generator" className="underline decoration-[var(--ink-300)] underline-offset-4">
            Roman Urdu
          </Link>
          , Hindi, Arabic, Persian, and more. Powered by AI.
        </p>
      </div>

      <div className="mt-8 flex w-full justify-center md:mt-10">
        <div className="flex w-full max-w-[800px] flex-col items-center gap-6 px-4">
          {/* Primary CTA */}
          <Link
            href="/caption"
            className="flex h-[56px] w-full max-w-[420px] items-center justify-center gap-2.5 rounded-2xl bg-[var(--ink-800)] text-[17px] font-medium text-white transition-all hover:bg-[var(--ink-900)] hover:shadow-xl active:scale-[0.98]"
          >
            <svg
              className="size-5"
              fill="none"
              viewBox="0 0 24 24"
              strokeWidth={2}
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M9.813 15.904 9 18.75l-.813-2.846a4.5 4.5 0 0 0-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 0 0 3.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 0 0 3.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 0 0-3.09 3.09ZM18.259 8.715 18 9.75l-.259-1.035a3.375 3.375 0 0 0-2.455-2.456L14.25 6l1.036-.259a3.375 3.375 0 0 0 2.455-2.456L18 2.25l.259 1.035a3.375 3.375 0 0 0 2.455 2.456L21.75 6l-1.036.259a3.375 3.375 0 0 0-2.455 2.456Z"
              />
            </svg>
            Start Generating Captions
            <svg className="size-5" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3" />
            </svg>
          </Link>

          {/* Language flags */}
          <div className="flex items-center gap-3 text-[14px] text-[var(--ink-500)]">
            <span className="text-[18px]">🇺🇸</span>
            <span className="text-[18px]">🇵🇰</span>
            <span className="text-[18px]">🇮🇳</span>
            <span className="text-[18px]">🇸🇦</span>
            <span className="text-[18px]">🇪🇸</span>
            <span className="text-[18px]">🇫🇷</span>
            <span className="text-[18px]">🇩🇪</span>
            <span className="text-[18px]">🇯🇵</span>
            <span className="text-[var(--ink-400)]">+ 30 more languages</span>
          </div>

          <StyleCarousel />

          <p className="text-center text-[13px] leading-[18px] tracking-[0.325px] text-[var(--ink-400)]">
            Free to use • No sign-up required • By using AutoCaption, you agree to our{" "}
            <a
              href="/terms"
              className="underline decoration-[var(--ink-400)] underline-offset-2"
            >
              Terms
            </a>{" "}
            and{" "}
            <a
              href="/privacy"
              className="underline decoration-[var(--ink-400)] underline-offset-2"
            >
              Privacy Policy
            </a>
            .
          </p>
        </div>
      </div>
    </section>
  );
}
