"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import { ArrowLeft, ArrowRight, Star } from "lucide-react";
import { cn } from "@/lib/cn";
import type { HomeData } from "@/lib/types";

type Item = HomeData["testimonials"][number];

const GAP = 24; // px, matches gap-6

function initials(name: string) {
  return name
    .replace(/^[^:]*:\s*/, "")
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join("");
}

/**
 * Title + arrows, then a sliding row of cards: 1 per view on phones, 2 on tablets, 3 on desktop.
 * The row moves with a CSS transform, so a slide is one smooth step and never stops half-way.
 */
export function TestimonialsCarousel({
  items,
  title,
  text,
  prevLabel,
  nextLabel,
}: {
  items: Item[];
  title: string;
  text: string;
  prevLabel: string;
  nextLabel: string;
}) {
  const viewport = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);
  const [step, setStep] = useState(0); // card width + gap
  const [perView, setPerView] = useState(3);
  const touchX = useRef<number | null>(null);

  const measure = useCallback(() => {
    const el = viewport.current;
    const card = el?.querySelector("figure");
    if (!el || !card) return;
    const s = card.offsetWidth + GAP;
    setStep(s);
    setPerView(Math.max(1, Math.round((el.clientWidth + GAP) / s)));
  }, []);

  useEffect(() => {
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [measure]);

  const maxIndex = Math.max(0, items.length - perView);
  const current = Math.min(index, maxIndex);
  const go = (dir: 1 | -1) => setIndex(Math.min(maxIndex, Math.max(0, current + dir)));

  const arrowClass = (enabled: boolean) =>
    cn(
      "grid size-10 place-items-center rounded-full sm:size-12 transition-all duration-300",
      enabled
        ? "bg-brand-700 text-white shadow-[0_8px_20px_rgb(91_33_182/0.35)] hover:scale-105 hover:bg-brand-800"
        : "cursor-default border border-brand-200 bg-white text-brand-300",
    );

  return (
    <div>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between sm:gap-6">
        <div className="min-w-0">
          <h2 className="flex items-start gap-3 text-balance font-display text-[22px] font-extrabold leading-tight text-ink-900 sm:gap-4 sm:text-3xl">
            <span className="mt-[0.55em] h-1 w-6 shrink-0 rounded-full bg-brand-600 sm:w-10" aria-hidden />
            {title}
          </h2>
          <p className="mt-2 pl-9 text-sm leading-relaxed text-ink-500 sm:pl-14">{text}</p>
        </div>
        {maxIndex > 0 && (
          <div className="flex shrink-0 gap-2 pl-9 sm:gap-3 sm:pl-0">
            <button type="button" onClick={() => go(-1)} disabled={current === 0} aria-label={prevLabel} className={arrowClass(current > 0)}>
              <ArrowLeft className="size-5" />
            </button>
            <button type="button" onClick={() => go(1)} disabled={current === maxIndex} aria-label={nextLabel} className={arrowClass(current < maxIndex)}>
              <ArrowRight className="size-5" />
            </button>
          </div>
        )}
      </div>

      {/* Padding inside the clipping box keeps the card shadows visible. */}
      <div className="-mx-4 mt-6 overflow-hidden px-4 py-4 sm:ml-10">
        <div
          ref={viewport}
          onTouchStart={(e) => (touchX.current = e.touches[0].clientX)}
          onTouchEnd={(e) => {
            if (touchX.current === null) return;
            const dx = e.changedTouches[0].clientX - touchX.current;
            if (Math.abs(dx) > 40) go(dx < 0 ? 1 : -1);
            touchX.current = null;
          }}
        >
          <div
            className="flex gap-6 transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
            style={{ transform: `translateX(-${current * step}px)` }}
          >
            {items.map((item, i) => (
              <figure
                key={item.author_name + item.quote}
                aria-hidden={i < current || i >= current + perView}
                className="flex w-full shrink-0 gap-4 rounded-2xl border border-ink-100 bg-white p-6 shadow-[0_10px_30px_rgb(30_10_69/0.08)] sm:w-[calc((100%-24px)/2)] lg:w-[calc((100%-48px)/3)]"
              >
                {item.photo_url ? (
                  <Image src={item.photo_url} alt="" width={56} height={56} className="size-14 shrink-0 rounded-full object-cover" />
                ) : (
                  <span className="grid size-14 shrink-0 place-items-center rounded-full bg-brand-100 font-display text-lg font-bold text-brand-700" aria-hidden>
                    {initials(item.author_name)}
                  </span>
                )}
                <div className="min-w-0">
                  <figcaption>
                    <p className="font-display text-[15px] font-bold text-ink-900">{item.author_name}</p>
                    {item.author_role && <p className="text-[13px] text-ink-500">{item.author_role}</p>}
                  </figcaption>
                  <div className="mt-1.5 flex gap-0.5" role="img" aria-label={`${item.rating}/5`}>
                    {Array.from({ length: 5 }, (_, s) => (
                      <Star
                        key={s}
                        className={s < item.rating ? "size-4 fill-amber-400 text-amber-400" : "size-4 fill-ink-100 text-ink-100"}
                        aria-hidden
                      />
                    ))}
                  </div>
                  <blockquote className="mt-2.5 text-sm leading-relaxed text-ink-700">“{item.quote}”</blockquote>
                </div>
              </figure>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
