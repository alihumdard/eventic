"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import { cn } from "@/lib/cn";

type Labels = { region: string; prev: string; next: string; goTo: string; pause: string; play: string };

const DELAY = 6500;

/**
 * Home hero as a slider (client request, modelled on the GMA site): slides fade into each other, the
 * active one's text rises in and its background slowly zooms. Autoplay every 6.5 s; it pauses on hover,
 * on keyboard focus, when the tab is hidden and for "reduce motion" users. Arrows, dots with a progress
 * bar, swipe on touch screens. All slides share one grid cell, so the hero is as tall as the tallest one.
 */
export function HeroSlider({ slides, labels, className }: { slides: ReactNode[]; labels: Labels; className?: string }) {
  const count = slides.length;
  const [index, setIndex] = useState(0);
  // Bumped on every move, so a click on the current dot also restarts the timer and the progress bar.
  const [turn, setTurn] = useState(0);
  const [hover, setHover] = useState(false);
  const [focus, setFocus] = useState(false);
  const [stopped, setStopped] = useState(false);
  const [reduced, setReduced] = useState(false);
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
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReduced(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    const vis = () => setHidden(document.hidden);
    document.addEventListener("visibilitychange", vis);
    return () => {
      mq.removeEventListener("change", sync);
      document.removeEventListener("visibilitychange", vis);
    };
  }, []);

  const playing = !hover && !focus && !stopped && !reduced && !hidden && count > 1;

  useEffect(() => {
    if (!playing) return;
    const id = window.setTimeout(() => go(index + 1), DELAY);
    return () => window.clearTimeout(id);
  }, [playing, index, turn, go]);

  return (
    <section
      aria-roledescription="carousel"
      aria-label={labels.region}
      className={cn("relative isolate overflow-hidden bg-brand-950", className)}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      onFocus={() => setFocus(true)}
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
              "group/slide col-start-1 row-start-1 transition-opacity duration-1000 ease-out motion-reduce:transition-none",
              i === index ? "z-10 opacity-100" : "z-0 opacity-0",
            )}
          >
            {slide}
          </div>
        ))}
      </div>

      {count > 1 && (
        <>
          {/* Controls in one pill above the search card that overlaps the bottom of the hero (side arrows would cover the text). */}
          <div className="absolute bottom-[58px] left-1/2 z-20 flex -translate-x-1/2 items-center gap-1.5 rounded-full bg-brand-950/40 px-1 py-0.5 backdrop-blur sm:bottom-16">
            <button
              type="button"
              onClick={() => go(index - 1)}
              aria-label={labels.prev}
              className="mr-1 grid size-7 place-items-center rounded-full text-white/85 transition hover:bg-white/15 hover:text-white"
            >
              <ChevronLeft className="size-4" aria-hidden />
            </button>
            {slides.map((_, i) => (
              <button
                key={i}
                type="button"
                onClick={() => go(i)}
                aria-label={labels.goTo.replace("{n}", String(i + 1)).replace("{total}", String(count))}
                aria-current={i === index}
                className="grid h-6 place-items-center"
              >
                <span
                  className={cn(
                    "relative block h-1.5 overflow-hidden rounded-full bg-white/40 shadow-[0_0_0_1px_rgb(0_0_0/0.08)] transition-all duration-300",
                    i === index ? "w-9" : "w-1.5 hover:bg-white/70",
                  )}
                >
                  {i === index && (
                    <span
                      key={`${turn}-${playing}`}
                      className="absolute inset-0 origin-left rounded-full bg-white"
                      style={playing ? { animation: `hero-progress ${DELAY}ms linear forwards` } : undefined}
                    />
                  )}
                </span>
              </button>
            ))}
            <button
              type="button"
              onClick={() => go(index + 1)}
              aria-label={labels.next}
              className="ml-1 grid size-7 place-items-center rounded-full text-white/85 transition hover:bg-white/15 hover:text-white"
            >
              <ChevronRight className="size-4" aria-hidden />
            </button>
            <button
              type="button"
              onClick={() => setStopped((s) => !s)}
              aria-label={stopped ? labels.play : labels.pause}
              className="grid size-7 place-items-center rounded-full text-white/80 transition hover:bg-white/15 hover:text-white"
            >
              {stopped ? <Play className="size-3.5 fill-current" aria-hidden /> : <Pause className="size-3.5 fill-current" aria-hidden />}
            </button>
          </div>
        </>
      )}
    </section>
  );
}
