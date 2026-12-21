// Events listing (screen 02): loading the list from the API (demo snapshot when no backend is set).
import { api } from "@/lib/api";
import { demoEvents, usesDemoData } from "@/lib/demo";
import { filtersToQuery, PER_PAGE, type EventFilters } from "@/lib/event-filters";
import type { EventList } from "@/lib/types";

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
