// Design preview data for when no backend is reachable (for example the Vercel preview before the
// Laravel API is online). It is a snapshot of the local seeded API, so the pages show their full design.
// It is used ONLY when NEXT_PUBLIC_API_URL is not set to a real server: once the live API URL is set,
// a failed call shows the normal empty states and these samples never appear (section 13: no fake content).
import type { EventList, EventSummary, HomeData } from "@/lib/types";
import type { EventFilters } from "@/lib/event-filters";
import homeFr from "./home.fr.json";
import homeEn from "./home.en.json";
import eventsFr from "./events.fr.json";
import eventsEn from "./events.en.json";

const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? "";

export const usesDemoData = !apiUrl || /\/\/(localhost|127\.0\.0\.1)[:/]/.test(apiUrl);

export function demoHome(locale: string): HomeData {
  return (locale === "en" ? homeEn : homeFr) as HomeData;
}

/** Rough copy of the API date ranges (week = until Sunday, weekend = Saturday and Sunday). */
function inRange(iso: string, date: EventFilters["date"]): boolean {
  if (!date) return true;
  const start = new Date();
  start.setHours(0, 0, 0, 0);
  const at = new Date(iso);
  const end = new Date(start);
  const toSunday = (7 - start.getDay()) % 7;
  if (date === "today") end.setDate(end.getDate() + 1);
  if (date === "week" || date === "weekend") end.setDate(end.getDate() + toSunday + 1);
  if (date === "month") end.setMonth(end.getMonth() + 1, 1);
  const from = date === "weekend" ? new Date(end.getTime() - 2 * 86400000) : start;
  return at >= from && at < end;
}

/** Same filters, sort, facets and paging as GET /events, applied to the snapshot. */
export function demoEvents(locale: string, f: EventFilters, perPage: number): EventList {
  const all = (locale === "en" ? eventsEn : eventsFr) as EventSummary[];
  const q = f.q?.toLowerCase();
  const base = all.filter(
    (e) =>
      (!q || e.title.toLowerCase().includes(q) || e.venue_name.toLowerCase().includes(q)) &&
      (!f.city || e.city === f.city) &&
      (f.max_price === undefined || (e.price_from ?? 0) <= f.max_price) &&
      inRange(e.starts_at, f.date),
  );
  const categories: Record<string, number> = {};
  for (const e of base) categories[e.category] = (categories[e.category] ?? 0) + 1;

  const rows = base.filter((e) => !f.categories.length || f.categories.includes(e.category));
  if (f.sort === "price_asc") rows.sort((a, b) => (a.price_from ?? 0) - (b.price_from ?? 0));
  if (f.sort === "price_desc") rows.sort((a, b) => (b.price_from ?? 0) - (a.price_from ?? 0));

  const lastPage = Math.max(1, Math.ceil(rows.length / perPage));
  const page = Math.min(f.page, lastPage);
  return {
    data: rows.slice((page - 1) * perPage, page * perPage),
    meta: {
      current_page: page,
      last_page: lastPage,
      total: rows.length,
      per_page: perPage,
      facets: {
        cities: [...new Set(all.map((e) => e.city))].sort(),
        categories, max_price: Math.max(0, ...all.flatMap((e) => (e.ticket_categories ?? []).map((c) => c.price))) },
    },
  };
}

export function demoEvent(locale: string, slug: string): EventSummary | null {
  const all = (locale === "en" ? eventsEn : eventsFr) as EventSummary[];
  return all.find((e) => e.slug === slug) ?? null;
}
