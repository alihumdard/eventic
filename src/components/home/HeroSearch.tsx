"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { CalendarDays, ChevronDown, MapPin, Search } from "lucide-react";
import { useRouter } from "@/i18n/navigation";
import { Button } from "@/components/ui/Button";

/**
 * Search bar (home and events listing): sends q, city and date to the events listing (screen 02).
 * On the listing, `initial` pre-fills it and `keep` carries the other filters (category, price, sort).
 */
export function HeroSearch({
  cities,
  initial = {},
  keep = {},
}: {
  cities: string[];
  initial?: { q?: string; city?: string; date?: string };
  keep?: Record<string, string>;
}) {
  const t = useTranslations("home");
  const router = useRouter();
  const [q, setQ] = useState(initial.q ?? "");
  const [city, setCity] = useState(initial.city ?? "");
  const [date, setDate] = useState(initial.date ?? "");

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const params = new URLSearchParams(keep);
    if (q.trim()) params.set("q", q.trim());
    if (city) params.set("city", city);
    if (date) params.set("date", date);
    const query = params.toString();
    router.push(query ? `/events?${query}` : "/events");
  }

  const field = "h-12 w-full rounded-lg border border-ink-200 bg-white text-sm text-ink-800 outline-none transition focus:border-brand-500 focus:ring-2 focus:ring-brand-100";

  return (
    <form
      onSubmit={submit}
      role="search"
      className="grid gap-3 rounded-2xl border border-ink-100 bg-white p-3 shadow-[0_12px_40px_rgb(30_10_69/0.12)] sm:grid-cols-2 md:grid-cols-[1fr_1fr_auto] lg:grid-cols-[1fr_200px_180px_auto]"
    >
      <label className="relative sm:col-span-2 md:col-span-3 lg:col-span-1">
        <span className="sr-only">{t("search")}</span>
        <Search className="pointer-events-none absolute left-4 top-1/2 size-5 -translate-y-1/2 text-brand-600" aria-hidden />
        <input
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder={t("searchPlaceholder")}
          maxLength={100}
          className={`${field} pl-12 pr-4 placeholder:text-ink-400`}
        />
      </label>

      <label className="relative">
        <span className="sr-only">{t("allLocations")}</span>
        <MapPin className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-brand-600" aria-hidden />
        <select value={city} onChange={(e) => setCity(e.target.value)} className={`${field} appearance-none pl-10 pr-9`}>
          <option value="">{t("allLocations")}</option>
          {cities.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
        <ChevronDown className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-ink-500" aria-hidden />
      </label>

      <label className="relative">
        <span className="sr-only">{t("anyDate")}</span>
        <CalendarDays className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-brand-600" aria-hidden />
        <select value={date} onChange={(e) => setDate(e.target.value)} className={`${field} appearance-none pl-10 pr-9`}>
          <option value="">{t("anyDate")}</option>
          <option value="today">{t("today")}</option>
          <option value="week">{t("week")}</option>
          <option value="weekend">{t("weekend")}</option>
          <option value="month">{t("month")}</option>
        </select>
        <ChevronDown className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-ink-500" aria-hidden />
      </label>

      <Button type="submit" size="lg" className="h-12 px-10 sm:col-span-2 md:col-span-1">
        {t("search")}
      </Button>
    </form>
  );
}
