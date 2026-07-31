import { homeFaqItems } from "@/lib/content";

export function HomeFaq() {
  return (
    <section
      aria-labelledby="home-faq-heading"
      className="mx-auto flex w-full max-w-[1040px] flex-col gap-8 px-5 py-[80px] md:flex-row md:gap-16"
    >
      <div className="md:w-[340px]">
        <p className="mb-4 text-[13px] font-medium uppercase tracking-[0.12em] text-[var(--ink-500)]">
          AutoCaption.app
        </p>
        <h2
          id="home-faq-heading"
          className="font-serif text-[32px] leading-[1.1] tracking-[-0.01em] text-[var(--ink-800)] md:text-[48px]"
        >
          Common questions before you caption a video.
        </h2>
      </div>

      <div className="flex-1 divide-y divide-[var(--ink-200)] border-y border-[var(--ink-200)]">
        {homeFaqItems.map((item) => (
          <article key={item.question} className="py-7">
            <h3 className="text-[18px] font-semibold text-[var(--ink-800)]">
              {item.question}
            </h3>
            <p className="mt-3 text-[16px] leading-[1.65] text-[var(--ink-600)]">
              {item.answer}
            </p>
          </article>
        ))}
      </div>
    </section>
  );
}
