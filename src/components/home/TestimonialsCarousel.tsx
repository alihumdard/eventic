"use client";

import { useRef } from "react";
import Image from "next/image";
import { ArrowLeft, ArrowRight, Star } from "lucide-react";
import type { HomeData } from "@/lib/types";

type Item = HomeData["testimonials"][number];

function initials(name: string) {
  return name
    .replace(/^[^:]*:\s*/, "")
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join("");
}

/** Header (title + arrows) and a scroll-snap row of cards: 1 per view on phones, 2 on tablets, 3 on desktop. */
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
  const track = useRef<HTMLDivElement>(null);
  const scroll = (dir: 1 | -1) => {
    const el = track.current;
    if (!el) return;
    const card = el.firstElementChild as HTMLElement | null;
    el.scrollBy({ left: dir * ((card?.offsetWidth ?? 300) + 24), behavior: "smooth" });
  };
  const arrows = items.length > 3;

  return (
    <div>
      <div className="flex items-end justify-between gap-6">
        <div>
          <h2 className="flex items-center gap-4 font-display text-2xl font-extrabold text-ink-900 sm:text-3xl">
            <span className="h-1 w-10 shrink-0 rounded-full bg-brand-600" aria-hidden />
            {title}
          </h2>
          <p className="mt-2 pl-14 text-sm text-ink-500">{text}</p>
        </div>
        {arrows && (
          <div className="flex shrink-0 gap-3">
            <button
              type="button"
              onClick={() => scroll(-1)}
              aria-label={prevLabel}
              className="grid size-12 place-items-center rounded-full border border-brand-200 bg-white text-brand-400 transition hover:border-brand-500 hover:text-brand-700"
            >
              <ArrowLeft className="size-5" />
            </button>
            <button
              type="button"
              onClick={() => scroll(1)}
              aria-label={nextLabel}
              className="grid size-12 place-items-center rounded-full bg-brand-700 text-white shadow-[0_8px_20px_rgb(91_33_182/0.35)] transition hover:bg-brand-800"
            >
              <ArrowRight className="size-5" />
            </button>
          </div>
        )}
      </div>

      <div
        ref={track}
        className="-mx-2 mt-8 flex snap-x snap-mandatory gap-6 overflow-x-auto px-2 pb-4 [scrollbar-width:none] sm:pl-14 [&::-webkit-scrollbar]:hidden"
      >
        {items.map((item) => (
          <figure
            key={item.author_name + item.quote}
            className="flex w-[85%] shrink-0 snap-start gap-4 rounded-2xl border border-ink-100 bg-white p-6 shadow-[0_10px_30px_rgb(30_10_69/0.08)] sm:w-[calc((100%-24px)/2)] lg:w-[calc((100%-48px)/3)]"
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
                {Array.from({ length: 5 }, (_, i) => (
                  <Star
                    key={i}
                    className={i < item.rating ? "size-4 fill-amber-400 text-amber-400" : "size-4 fill-ink-100 text-ink-100"}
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
  );
}
