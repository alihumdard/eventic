"use client";

import { useTranslations } from "next-intl";
import { ChevronDown } from "lucide-react";
import { useRouter } from "@/i18n/navigation";
import { filtersToQuery, SORTS, type EventFilters } from "@/lib/event-filters";

const LABEL = { date: "sortDate", price_asc: "sortPriceAsc", price_desc: "sortPriceDesc" } as const;

export function SortSelect({ filters }: { filters: EventFilters }) {
  const t = useTranslations("events");
  const router = useRouter();

  return (
    <label className="flex items-center gap-2 text-sm text-ink-600">
      <span className="hidden whitespace-nowrap sm:inline">{t("sortBy")}</span>
      <span className="relative">
        <select
          value={filters.sort}
          aria-label={t("sortBy")}
          onChange={(e) => {
            const query = filtersToQuery({ ...filters, sort: e.target.value as EventFilters["sort"], page: 1 });
            router.push(query ? `/events?${query}` : "/events", { scroll: false });
          }}
          className="h-11 appearance-none rounded-xl border border-ink-200 bg-white pl-4 pr-10 text-sm font-semibold text-ink-800 shadow-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
        >
          {SORTS.map((s) => (
            <option key={s} value={s}>
              {t(LABEL[s])}
            </option>
          ))}
        </select>
        <ChevronDown className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-ink-500" aria-hidden />
      </span>
    </label>
  );
}
