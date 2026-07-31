"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { videoStyles } from "@/lib/content";
import { ChevronLeftIcon, ChevronRightIcon } from "@/components/icons";

export function StyleCarousel() {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [canLeft, setCanLeft] = useState(false);
  const [canRight, setCanRight] = useState(true);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const update = () => {
      setCanLeft(el.scrollLeft > 4);
      setCanRight(el.scrollLeft < el.scrollWidth - el.clientWidth - 4);
    };
    update();
    el.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      el.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, []);

  const nudge = (direction: 1 | -1) => {
    const el = scrollRef.current;
    if (!el) return;
    el.scrollBy({ left: direction * 400, behavior: "smooth" });
  };

  return (
    <div className="relative w-full max-w-[768px]">
      <div
        ref={scrollRef}
        className="flex gap-3 overflow-x-auto overflow-y-hidden scroll-smooth px-1 py-1"
        style={{
          scrollbarWidth: "none",
          msOverflowStyle: "none",
        }}
      >
        {videoStyles.map((style) => (
          <StyleThumbnail key={style.name} style={style} />
        ))}
      </div>

      <NavZone side="left" visible={canLeft} onClick={() => nudge(-1)} />
      <NavZone side="right" visible={canRight} onClick={() => nudge(1)} />
    </div>
  );
}

function StyleThumbnail({ style }: { style: (typeof videoStyles)[number] }) {
  return (
    <div
      className="relative h-[311px] w-[175px] shrink-0 overflow-hidden rounded-[12px] bg-white transition-transform duration-200 hover:scale-[1.03]"
      style={{ boxShadow: "0 2px 12px rgba(0,0,0,0.08)" }}
    >
      <Image
        src={style.thumbnail}
        alt={style.name}
        fill
        sizes="175px"
        className="object-cover"
      />
      <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/50 to-transparent p-2.5 pt-8 text-white">
        <p className="text-[13px] font-medium drop-shadow-[0_1px_4px_rgba(0,0,0,0.6)]">{style.name}</p>
      </div>
    </div>
  );
}

function NavZone({
  side,
  visible,
  onClick,
}: {
  side: "left" | "right";
  visible: boolean;
  onClick: () => void;
}) {
  return (
    <div
      aria-hidden={!visible}
      className={`pointer-events-none absolute top-0 h-full w-12 ${
        side === "left" ? "left-0" : "right-0"
      } flex items-center transition-opacity duration-200 ${visible ? "opacity-100" : "opacity-0"}`}
      style={{
        background:
          side === "left"
            ? "linear-gradient(to right, rgba(247,245,247,1), rgba(247,245,247,0))"
            : "linear-gradient(to left, rgba(247,245,247,1), rgba(247,245,247,0))",
      }}
    >
      <button
        type="button"
        onClick={onClick}
        aria-label={side === "left" ? "Scroll left" : "Scroll right"}
        className={`pointer-events-auto flex size-10 items-center justify-center rounded-full bg-white text-[var(--ink-800)] ${
          side === "left" ? "ml-1" : "ml-auto mr-1"
        }`}
        style={{ boxShadow: "0 2px 8px rgba(0,0,0,0.08), 0 0 0 0.5px rgba(0,0,0,0.05)" }}
      >
        {side === "left" ? <ChevronLeftIcon className="size-5" aria-hidden /> : <ChevronRightIcon className="size-5" aria-hidden />}
      </button>
    </div>
  );
}
