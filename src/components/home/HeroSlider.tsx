"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { cn } from "@/lib/cn";

export type HeroSlide = {
  node: ReactNode;
  /** How long the slide stays, in ms. */
  duration: number;
  /** Light background: the dots turn purple so they stay visible. */
  light?: boolean;
};

/**
 * Home hero as a slider (client request, modelled on the GMA site): slides fade into each other and the
 * active one plays its entrance animation (see HeroSlides). Autoplay; it pauses on mouse hover, on keyboard
 * focus and when the tab is hidden. Dots with a progress bar, arrow keys, swipe.
 * All slides share one grid cell, so the hero is as tall as the tallest one.
 */
export function HeroSlider({ slides, label, goTo, className }: { slides: HeroSlide[]; label: string; goTo: string; className?: string }) {
  const count = slides.length;
  const [index, setIndex] = useState(0);
  // Bumped on every move, so a click on the current dot also restarts the timer and the progress bar.
  const [turn, setTurn] = useState(0);
  const [hover, setHover] = useState(false);
  const [focus, setFocus] = useState(false);
  const [hidden, setHidden] = useState(false);
  const touchX = useRef<number | null>(null);

  const go = useCallback(
    (i: number) => {
      setIndex(((i % count) + count) % count);
      setTurn((n) => n + 1);
    },
    [count],
  );

  useEffect(() => {
    const vis = () => setHidden(document.hidden);
    document.addEventListener("visibilitychange", vis);
    return () => document.removeEventListener("visibilitychange", vis);
  }, []);

  // "Reduce motion" (also turned on by battery savers on many phones) keeps the autoplay, which is only a
  // fade; the entrance moves are softened in CSS instead (globals.css).
  const playing = !hover && !focus && !hidden && count > 1;
  const duration = slides[index].duration;

  useEffect(() => {
    if (!playing) return;
    const id = window.setTimeout(() => go(index + 1), duration);
    return () => window.clearTimeout(id);
  }, [playing, index, turn, duration, go]);

  const light = slides[index].light;

  return (
    <section
      aria-roledescription="carousel"
      aria-label={label}
      className={cn("relative isolate overflow-hidden bg-brand-950", className)}
      // Only a real mouse pauses: on phones a tap fires mouseenter with no mouseleave, which froze the slider.
      onPointerEnter={(e) => e.pointerType === "mouse" && setHover(true)}
      onPointerLeave={(e) => e.pointerType === "mouse" && setHover(false)}
      // Only keyboard focus pauses; a tap on a dot also focuses it, and that must not stop the autoplay.
      onFocus={(e) => (e.target as Element).matches(":focus-visible") && setFocus(true)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setFocus(false);
      }}
      onKeyDown={(e) => {
        if (e.key === "ArrowLeft") go(index - 1);
        if (e.key === "ArrowRight") go(index + 1);
      }}
      onTouchStart={(e) => (touchX.current = e.touches[0].clientX)}
      onTouchEnd={(e) => {
        if (touchX.current === null) return;
        const dx = e.changedTouches[0].clientX - touchX.current;
        touchX.current = null;
        if (Math.abs(dx) > 50) go(index + (dx < 0 ? 1 : -1));
      }}
    >
      <div className="grid h-full">
        {slides.map((slide, i) => (
          <div
            key={i}
            role="group"
            aria-roledescription="slide"
            aria-label={`${i + 1} / ${count}`}
            aria-hidden={i !== index}
            inert={i !== index}
            data-active={i === index}
            className={cn(
              "group/slide col-start-1 row-start-1 transition-opacity duration-1000 ease-out",
              i === index ? "z-10 opacity-100" : "z-0 opacity-0",
            )}
          >
            {slide.node}
          </div>
        ))}
      </div>

      {count > 1 && (
        // Dots only, like the GMA hero; they sit above the search card that overlaps the bottom of the hero.
        <div className="absolute bottom-[58px] left-1/2 z-20 flex -translate-x-1/2 items-center gap-1 sm:bottom-16">
          {slides.map((_, i) => (
            <button
              key={i}
              type="button"
              onClick={() => go(i)}
              aria-label={goTo.replace("{n}", String(i + 1)).replace("{total}", String(count))}
              aria-current={i === index}
              className="grid h-6 place-items-center rounded-full px-0.5 outline-none focus-visible:ring-2 focus-visible:ring-brand-400"
            >
              <span
                className={cn(
                  "relative block h-1.5 overflow-hidden rounded-full transition-all duration-300",
                  light ? "bg-brand-200" : "bg-white/45 shadow-[0_1px_3px_rgb(0_0_0/0.25)]",
                  i === index ? "w-9" : cn("w-2.5", light ? "hover:bg-brand-300" : "hover:bg-white/70"),
                )}
              >
                {i === index && (
                  <span
                    key={`${turn}-${playing}`}
                    className={cn("absolute inset-0 origin-left rounded-full", light ? "bg-brand-600" : "bg-white")}
                    style={playing ? { animation: `hero-progress ${duration}ms linear forwards` } : undefined}
                  />
                )}
              </span>
            </button>
          ))}
        </div>
      )}
    </section>
  );
}
