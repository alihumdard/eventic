// Events listing (screen 02): loading the list from the API (demo snapshot when no backend is set).
import { api, ApiError } from "@/lib/api";
import { demoEvent, demoEvents, usesDemoData } from "@/lib/demo";
import { filtersToQuery, PER_PAGE, type EventFilters } from "@/lib/event-filters";
import type { EventList, EventSummary } from "@/lib/types";

export async function getEvents(locale: string, f: EventFilters): Promise<EventList | null> {
  const query = filtersToQuery({ ...f, page: undefined });
  try {
    return await api<EventList>(`/events?${query}${query ? "&" : ""}per_page=${PER_PAGE}&page=${f.page}`, {
      locale,
      revalidate: 60,
    });
  } catch {
    return usesDemoData ? demoEvents(locale, f, PER_PAGE) : null;
  }
}

/** Event details (screen 03). null when the event does not exist or is not public. */
export async function getEvent(locale: string, slug: string): Promise<EventSummary | null> {
  try {
    const res = await api<{ data: EventSummary }>(`/events/${encodeURIComponent(slug)}`, { locale, revalidate: 60 });
    return res.data;
  } catch (e) {
    if (e instanceof ApiError && e.status === 404) return null;
    if (!usesDemoData) return null;
    const demo = demoEvent(locale, slug);
    return demo ? { ...demo, demo: true } : null;
  }
}
