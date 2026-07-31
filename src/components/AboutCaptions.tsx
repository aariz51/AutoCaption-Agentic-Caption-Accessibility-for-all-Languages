import Image from "next/image";

export function AboutAutoCaption() {
  return (
    <section
      id="about"
      aria-labelledby="about-heading"
      className="relative mt-[100px] flex justify-center overflow-hidden px-5 py-[80px] md:py-[150px]"
    >
      <div className="flex w-full max-w-[1200px] flex-col items-center gap-10 md:flex-row md:gap-20">
        <div className="flex w-full max-w-[620px] flex-col gap-10">
          <h2
            id="about-heading"
            className="font-serif text-[28px] leading-[1.1] tracking-[-0.01em] text-[var(--ink-800)] md:text-[48px] md:leading-[48px]"
          >
            About AutoCaption
          </h2>
          <p className="text-[18px] leading-[1.3] text-[var(--ink-600)]">
            AutoCaption is the caption generation app at autocaption.app, built for creators, agencies and brands. The workflow transcribes video, detects mixed-language speech, and produces editable timestamped captions in 40+ languages. Free to use, no sign-up required.
          </p>
          <div className="flex flex-col gap-2">
            <a
              href="/caption"
              className="flex w-[219px] items-center justify-center gap-2 rounded-[15px] bg-[var(--ink-800)] px-5 py-3.5 text-[16px] font-medium text-white transition-all hover:bg-[var(--ink-900)] hover:shadow-lg"
            >
              Try It Free
              <svg className="size-5" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3" />
              </svg>
            </a>
          </div>
        </div>

        <div className="relative flex w-full max-w-[500px] items-center justify-center">
          <div className="relative aspect-[500/500] w-full">
            <Image
              src="/images/start-3-light.png"
              alt="AutoCaption AI video captioning — automated transcription, translation, and styling"
              fill
              sizes="(max-width: 768px) 100vw, 500px"
              className="object-contain"
              loading="eager"
            />
          </div>
        </div>
      </div>
    </section>
  );
}
