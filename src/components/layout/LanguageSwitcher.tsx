"use client";

import { useEffect, useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { ChevronDown } from "lucide-react";
import { routing, type Locale } from "@/i18n/routing";
import { cn } from "@/lib/cn";
import { FlagFr, FlagGb } from "@/components/icons";

const LABELS: Record<
  Locale,
  { short: string; name: string; Flag: typeof FlagFr }
> = {
  fr: { short: "FR", name: "Français", Flag: FlagFr },
  en: { short: "EN", name: "English", Flag: FlagGb },
};

const flagClass =
  "h-3.5 w-5 shrink-0 rounded-[3px] shadow-[0_0_0_1px_rgb(0_0_0/0.08)]";

/**
 * Switches the language. URLs carry no locale, so the choice lives in the NEXT_LOCALE cookie that the
 * middleware reads; the page reloads at the same URL (query string kept) in the new language.
 */
export function LanguageSwitcher({
  variant = "compact",
}: {
  variant?: "compact" | "full" | "segmented";
}) {
  const t = useTranslations("nav");
  const locale = useLocale() as Locale;
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const close = (e: MouseEvent) =>
      !ref.current?.contains(e.target as Node) && setOpen(false);
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);

  function choose(next: Locale) {
    setOpen(false);
    if (next === locale) return;
    setPending(true);
    document.cookie = `NEXT_LOCALE=${next}; path=/; max-age=31536000; samesite=lax`;
    window.location.reload();
  }

  const current = LABELS[locale];

  // Two side-by-side buttons, used in the mobile menu drawer.
  if (variant === "segmented") {
    return (
      <div
        role="radiogroup"
        aria-label={t("language")}
        className={cn(
          "grid grid-cols-2 gap-1 rounded-xl bg-ink-100 p-1",
          pending && "opacity-60",
        )}
      >
        {routing.locales.map((l) => {
          const Flag = LABELS[l].Flag;
          const on = l === locale;
          return (
            <button
              key={l}
              type="button"
              role="radio"
              aria-checked={on}
              onClick={() => choose(l)}
              className={cn(
                "flex h-10 items-center justify-center gap-2 rounded-lg text-sm font-semibold transition-all",
                on
                  ? "bg-white text-brand-700 shadow-sm"
                  : "text-ink-600 hover:text-ink-900",
              )}
            >
              <Flag className={flagClass} />
              {LABELS[l].name}
            </button>
          );
        })}
      </div>
    );
  }

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={t("language")}
        className={cn(
          "flex items-center gap-2 rounded-lg border text-sm font-medium transition-colors",
          variant === "full"
            ? "h-10 w-full justify-between border-white/20 bg-white px-3 text-ink-800"
            : "h-10 border-ink-100 bg-ink-50 px-3 font-semibold text-ink-800 hover:border-brand-200",
          pending && "opacity-60",
        )}
      >
        <span className="flex items-center gap-2">
          <current.Flag className={flagClass} />
          {variant === "full" ? current.name : current.short}
        </span>
        <ChevronDown className="size-4" aria-hidden />
      </button>
      {open && (
        <ul
          role="listbox"
          className={cn(
            "absolute z-50 mt-1 min-w-36 overflow-hidden rounded-lg border border-ink-100 bg-white py-1 text-sm text-ink-800 shadow-card",
            variant === "full" ? "bottom-full mb-1 w-full" : "right-0",
          )}
        >
          {routing.locales.map((l) => (
            <li key={l}>
              <button
                type="button"
                role="option"
                aria-selected={l === locale}
                onClick={() => choose(l)}
                className={cn(
                  "flex w-full items-center gap-2 px-3 py-2 text-left hover:bg-brand-50",
                  l === locale && "font-semibold text-brand-700",
                )}
              >
                {(() => {
                  const Flag = LABELS[l].Flag;
                  return <Flag className={flagClass} />;
                })()}
                {LABELS[l].name}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
