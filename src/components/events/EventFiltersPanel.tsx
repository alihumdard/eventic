"use client";

import { useEffect, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import {
  CalendarDays,
  ChevronDown,
  MapPin,
  SlidersHorizontal,
  X,
} from "lucide-react";
import { useRouter } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import { formatFcfa } from "@/lib/format";
import {
  DATE_FILTERS,
  EVENT_CATEGORIES,
  filtersToQuery,
  type EventFilters,
} from "@/lib/event-filters";

type Props = {
  /** desktop: the sidebar card; mobile: the Filters button with its bottom sheet. */
  variant: "desktop" | "mobile";
  filters: EventFilters;
  cities: string[];
  counts: Record<string, number>;
  maxPrice: number;
};

/**
 * Filter sidebar of the events listing. Desktop: a card on the left. Phones and tablets: a "Filters" button
 * that opens the same form as a sheet from the bottom. Nothing changes until "Apply filters".
 */
export function EventFiltersPanel({
  variant,
  filters,
  cities,
  counts,
  maxPrice,
}: Props) {
  const t = useTranslations("events");
  const th = useTranslations("home");
  const tc = useTranslations("categories");
  const locale = useLocale();
  const router = useRouter();

  const [open, setOpen] = useState(false);
  const [city, setCity] = useState(filters.city ?? "");
  const [date, setDate] = useState(filters.date ?? "");
  const [cats, setCats] = useState<string[]>(filters.categories);
  const ceiling = Math.max(maxPrice, 1000);
  const [price, setPrice] = useState(filters.max_price ?? ceiling);

  // The URL is the source of truth: follow it when it changes (category tiles, search bar, back button).
  useEffect(() => {
    setCity(filters.city ?? "");
    setDate(filters.date ?? "");
    setCats(filters.categories);
    setPrice(filters.max_price ?? ceiling);
  }, [filters, ceiling]);

  useEffect(() => {
    if (!open) return;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  const activeCount =
    (filters.city ? 1 : 0) +
    (filters.date ? 1 : 0) +
    (filters.max_price ? 1 : 0) +
    filters.categories.length;

  function go(next: Partial<EventFilters>) {
    const query = filtersToQuery({
      q: filters.q,
      sort: filters.sort,
      ...next,
      page: 1,
    });
    setOpen(false);
    router.push(query ? `/events?${query}` : "/events", { scroll: false });
  }

  const apply = () =>
    go({
      city: city || undefined,
      date: (date || undefined) as EventFilters["date"],
      categories: cats,
      max_price: price < ceiling ? price : undefined,
    });
  const clear = () => go({ categories: [] });

  const toggle = (c: string) =>
    setCats((list) =>
      list.includes(c) ? list.filter((x) => x !== c) : [...list, c],
    );
  const select =
    "h-11 w-full appearance-none rounded-lg border border-ink-200 bg-white pl-10 pr-9 text-sm text-ink-800 outline-none transition focus:border-brand-500 focus:ring-2 focus:ring-brand-100";
  const pct = Math.round((price / ceiling) * 100);

  const form = (
    <div className="space-y-6">
      <div>
        <label
          htmlFor="f-city"
          className="font-display text-sm font-bold text-ink-900"
        >
          {t("location")}
        </label>
        <div className="relative mt-2">
          <MapPin
            className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-brand-600"
            aria-hidden
          />
          <select
            id="f-city"
            value={city}
            onChange={(e) => setCity(e.target.value)}
            className={select}
          >
            <option value="">{th("allLocations")}</option>
            {cities.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          <ChevronDown
            className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-ink-500"
            aria-hidden
          />
        </div>
      </div>

      <div>
        <label
          htmlFor="f-date"
          className="font-display text-sm font-bold text-ink-900"
        >
          {t("date")}
        </label>
        <div className="relative mt-2">
          <CalendarDays
            className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-brand-600"
            aria-hidden
          />
          <select
            id="f-date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className={select}
          >
            <option value="">{th("anyDate")}</option>
            {DATE_FILTERS.map((d) => (
              <option key={d} value={d}>
                {th(d)}
              </option>
            ))}
          </select>
          <ChevronDown
            className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-ink-500"
            aria-hidden
          />
        </div>
      </div>

      <div>
        <div className="flex items-baseline justify-between gap-3">
          <label
            htmlFor="f-price"
            className="font-display text-sm font-bold text-ink-900"
          >
            {t("price")}
          </label>
          <span className="text-xs font-semibold text-brand-700">
            {price >= ceiling
              ? t("priceAny")
              : t("upTo", { price: formatFcfa(price, locale) })}
          </span>
        </div>
        <input
          id="f-price"
          type="range"
          min={0}
          max={ceiling}
          step={500}
          value={price}
          onChange={(e) => setPrice(Number(e.target.value))}
          className="mt-4 h-1.5 w-full cursor-pointer appearance-none rounded-full accent-brand-600"
          style={{
            background: `linear-gradient(to right, var(--color-brand-600) ${pct}%, var(--color-ink-200) ${pct}%)`,
          }}
        />
        <div className="mt-2 flex justify-between text-xs font-medium text-ink-500">
          <span>{formatFcfa(0, locale)}</span>
          <span>{formatFcfa(ceiling, locale)}</span>
        </div>
      </div>

      <fieldset>
        <legend className="font-display text-sm font-bold text-ink-900">
          {t("type")}
        </legend>
        <div className="mt-3 space-y-1">
          {EVENT_CATEGORIES.map((c) => (
            <label
              key={c}
              className="flex cursor-pointer items-center gap-3 rounded-lg px-1 py-1.5 text-sm text-ink-700 hover:bg-brand-50/60"
            >
              <input
                type="checkbox"
                checked={cats.includes(c)}
                onChange={() => toggle(c)}
                className="size-[18px] cursor-pointer rounded border-ink-300 accent-brand-600"
              />
              <span className="flex-1">{tc(c)}</span>
              <span className="rounded-full bg-ink-100 px-2 py-0.5 text-xs font-semibold text-ink-600">
                {counts[c] ?? 0}
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      <button
        type="button"
        onClick={apply}
        className="h-12 w-full rounded-xl bg-gradient-to-r from-brand-600 to-fuchsia-600 text-sm font-semibold text-white shadow-[0_10px_24px_rgb(124_58_237/0.3)] transition hover:from-brand-700 hover:to-fuchsia-700"
      >
        {t("apply")}
      </button>
    </div>
  );

  const header = (
    <div className="flex items-center justify-between gap-3">
      <h2 className="flex items-center gap-2.5 font-display text-lg font-extrabold text-ink-900">
        <SlidersHorizontal className="size-5 text-brand-600" aria-hidden />
        {t("filters")}
      </h2>
      {activeCount > 0 && (
        <button
          type="button"
          onClick={clear}
          className="text-sm font-semibold text-brand-700 hover:underline"
        >
          {t("clearAll")}
        </button>
      )}
    </div>
  );

  if (variant === "desktop") {
    return (
      <aside className="hidden lg:block">
        <div className="sticky top-32 rounded-2xl border border-ink-100 bg-white p-6 shadow-card">
          {header}
          <div className="mt-6">{form}</div>
        </div>
      </aside>
    );
  }

  return (
    <>
      {/* Phones and tablets: button + bottom sheet */}
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="flex h-11 items-center gap-2 rounded-xl border border-ink-200 bg-white px-4 text-sm font-semibold text-ink-800 shadow-sm lg:hidden"
      >
        <SlidersHorizontal className="size-4 text-brand-600" aria-hidden />
        {t("showFilters")}
        {activeCount > 0 && (
          <span className="grid size-5 place-items-center rounded-full bg-brand-600 text-[11px] text-white">
            {activeCount}
          </span>
        )}
      </button>

      <div
        className={cn(
          "fixed inset-0 z-50 lg:hidden",
          !open && "pointer-events-none",
        )}
        aria-hidden={!open}
      >
        <div
          className={cn(
            "absolute inset-0 bg-brand-950/50 backdrop-blur-sm transition-opacity duration-300",
            open ? "opacity-100" : "opacity-0",
          )}
          onClick={() => setOpen(false)}
        />
        <div
          role="dialog"
          aria-modal="true"
          aria-label={t("filters")}
          inert={!open}
          className={cn(
            "absolute inset-x-0 bottom-0 flex max-h-[88dvh] flex-col rounded-t-3xl bg-white shadow-[0_-20px_60px_rgb(30_10_69/0.25)] transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]",
            open ? "translate-y-0" : "translate-y-full",
          )}
        >
          <div
            className="mx-auto mt-2.5 h-1.5 w-12 rounded-full bg-ink-200"
            aria-hidden
          />
          <div className="flex items-center gap-3 border-b border-ink-100 px-5 pb-4 pt-3">
            <div className="flex-1">{header}</div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label={t("close")}
              className="grid size-9 place-items-center rounded-full bg-ink-100 text-ink-700"
            >
              <X className="size-5" />
            </button>
          </div>
          <div className="overflow-y-auto px-5 py-5">{form}</div>
        </div>
      </div>
    </>
  );
}
