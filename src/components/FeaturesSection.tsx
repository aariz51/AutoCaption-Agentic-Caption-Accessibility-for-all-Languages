import Image from "next/image";
import { featureCards } from "@/lib/content";

export function FeaturesSection() {
  return (
    <section className="mx-auto flex w-full max-w-[1440px] flex-col gap-[60px] px-5 py-[60px]">
      <h2 className="mx-auto max-w-[895px] text-center font-serif text-[28px] leading-[1.1] tracking-[-0.01em] text-[var(--ink-800)] md:text-[48px]">
        Caption any video, in any language.
      </h2>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {featureCards.map((card) => (
          <article
            key={card.title}
            className="flex flex-col gap-10 rounded-[32px] bg-[var(--blue-50)] px-5 pb-10 pt-5"
          >
            <div className="flex h-[424px] items-center justify-center overflow-hidden rounded-[12px] bg-white">
              <Image
                src={card.image}
                alt={card.imageAlt}
                width={500}
                height={424}
                className="h-full w-full max-w-[500px] object-contain"
              />
            </div>
            <div className="flex flex-col gap-6 px-6">
              <h3 className="text-[24px] font-normal leading-[24px] tracking-[-0.24px] text-[var(--ink-800)]">
                {card.title}
              </h3>
              <p className="text-[18px] leading-[1.3] text-[var(--ink-600)]">
                {card.description}
              </p>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
