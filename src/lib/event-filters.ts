// Events listing (screen 02) filters: read from and written to the URL. Pure, safe for client components.

export const EVENT_CATEGORIES = ["concert", "conference", "comedy", "sport", "theatre", "festival", "other"] as const;
export const DATE_FILTERS = ["today", "week", "weekend", "month"] as const;
export const SORTS = ["date", "price_asc", "price_desc"] as const;
export const PER_PAGE = 9;

export type EventFilters = {
  q?: string;
  city?: string;
  date?: (typeof DATE_FILTERS)[number];
  categories: string[];
  max_price?: number;
  sort: (typeof SORTS)[number];
  page: number;
};

type Params = Record<string, string | string[] | undefined>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v)?.trim() || undefined;

export function parseFilters(sp: Params): EventFilters {
  const date = one(sp.date);
  const sort = one(sp.sort);
  const price = Number(one(sp.max_price));
  return {
    q: one(sp.q)?.slice(0, 100),
    city: one(sp.city),
    date: DATE_FILTERS.includes(date as never) ? (date as EventFilters["date"]) : undefined,
    categories: (one(sp.category) ?? "").split(",").filter((c) => EVENT_CATEGORIES.includes(c as never)),
    max_price: Number.isFinite(price) && price > 0 ? price : undefined,
    sort: SORTS.includes(sort as never) ? (sort as EventFilters["sort"]) : "date",
    page: Math.max(1, Math.floor(Number(one(sp.page)) || 1)),
  };
}

/** URL query for a set of filters (default values left out). */
export function filtersToQuery(f: Partial<EventFilters>): string {
  const p = new URLSearchParams();
  if (f.q) p.set("q", f.q);
  if (f.categories?.length) p.set("category", f.categories.join(","));
  if (f.city) p.set("city", f.city);
  if (f.date) p.set("date", f.date);
  if (f.max_price) p.set("max_price", String(f.max_price));
  if (f.sort && f.sort !== "date") p.set("sort", f.sort);
  if (f.page && f.page > 1) p.set("page", String(f.page));
  return p.toString();
}
