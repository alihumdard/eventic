import { getTranslations } from "next-intl/server";
import { ChevronsLeft, ChevronsRight } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import { filtersToQuery, type EventFilters } from "@/lib/event-filters";

/** 1 … 4 5 6 … 9: first, last and two around the current page. */
function pages(current: number, last: number): (number | "gap")[] {
  const set = new Set([1, last, current - 1, current, current + 1].filter((p) => p >= 1 && p <= last));
  const list = [...set].sort((a, b) => a - b);
  return list.flatMap((p, i) => (i > 0 && p - list[i - 1] > 1 ? (["gap", p] as const) : [p]));
}

export async function Pagination({ filters, last }: { filters: EventFilters; last: number }) {
  if (last <= 1) return null;
  const t = await getTranslations("events");
  const href = (page: number) => {
    const q = filtersToQuery({ ...filters, page });
    return q ? `/events?${q}` : "/events";
  };
  const box = "grid size-10 place-items-center rounded-xl text-sm font-semibold transition";
  const idle = "border border-ink-200 bg-white text-ink-700 hover:border-brand-300 hover:text-brand-700";
  const current = filters.page;

  return (
    <nav aria-label="Pagination" className="mt-10 flex flex-wrap items-center justify-center gap-2">
      {current > 1 ? (
        <Link href={href(current - 1)} aria-label={t("previous")} className={cn(box, idle)}>
          <ChevronsLeft className="size-4" />
        </Link>
      ) : (
        <span className={cn(box, "border border-ink-100 text-ink-300")} aria-hidden>
          <ChevronsLeft className="size-4" />
        </span>
      )}
      {pages(current, last).map((p, i) =>
        p === "gap" ? (
          <span key={`gap${i}`} className={cn(box, "text-ink-400")}>…</span>
        ) : (
          <Link
            key={p}
            href={href(p)}
            aria-label={t("page", { page: p })}
            aria-current={p === current ? "page" : undefined}
            className={cn(box, p === current ? "bg-brand-600 text-white shadow-[0_8px_18px_rgb(124_58_237/0.35)]" : idle)}
          >
            {p}
          </Link>
        ),
      )}
      {current < last ? (
        <Link href={href(current + 1)} aria-label={t("next")} className={cn(box, idle)}>
          <ChevronsRight className="size-4" />
        </Link>
      ) : (
        <span className={cn(box, "border border-ink-100 text-ink-300")} aria-hidden>
          <ChevronsRight className="size-4" />
        </span>
      )}
    </nav>
  );
}
