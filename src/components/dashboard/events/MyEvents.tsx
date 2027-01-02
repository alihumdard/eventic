"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import { useLocale, useTranslations } from "next-intl";
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  CalendarCheck2,
  CalendarDays,
  CalendarX2,
  ChevronLeft,
  ChevronRight,
  Coins,
  Copy,
  ExternalLink,
  EyeOff,
  FilePen,
  Home,
  Lightbulb,
  Link2,
  Loader2,
  MapPin,
  MoreHorizontal,
  Pencil,
  Plus,
  Rocket,
  Search,
  Trash2,
  Undo2,
  X,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { Link, useRouter } from "@/i18n/navigation";
import { api } from "@/lib/api";
import { cn } from "@/lib/cn";
import { categoryStyle } from "@/lib/event-media";
import { formatEventDate, formatEventTime, formatFcfa } from "@/lib/format";
import type { OrgEvent } from "@/lib/organizer-events";
import { DashboardShell } from "../DashboardShell";
import { CancelEventDialog } from "./CancelEventDialog";

type Filter = "all" | "published" | "draft" | "cancelled" | "past";
type SortCol = "date" | "tickets" | "revenue";
type Row = {
  id: number;
  slug: string;
  title: string;
  category: string;
  status: OrgEvent["status"];
  visibility: OrgEvent["visibility"];
  starts_at: string | null;
  venue_name: string;
  city: string;
  poster_url: string | null;
  capacity: number;
  sold: number;
  revenue: number;
  over: boolean;
  deletable: boolean;
};
type ListResponse = {
  data: Row[];
  meta: { current_page: number; last_page: number; total: number; from: number | null; to: number | null };
  counts: Record<Filter, number>;
  revenue: number;
};

const FILTERS: { f: Filter; dot: string }[] = [
  { f: "all", dot: "" },
  { f: "published", dot: "bg-emerald-500" },
  { f: "draft", dot: "bg-amber-500" },
  { f: "cancelled", dot: "bg-red-500" },
  { f: "past", dot: "bg-ink-400" },
];

/** "sam. 2 janv. 2027" / "Sat 2 Jan 2027", in Niger time. */
const shortDate = (iso: string, locale: string) =>
  new Intl.DateTimeFormat(locale === "en" ? "en-GB" : "fr-FR", { weekday: "short", day: "numeric", month: "short", year: "numeric", timeZone: "Africa/Niamey" }).format(new Date(iso));

type Shown = "draft" | "published" | "ended" | "cancelled";
const shownStatus = (r: Row): Shown => (r.status === "published" && r.over ? "ended" : r.status === "ended" ? "ended" : r.status);
const STATUS_STYLE: Record<Shown, string> = {
  published: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  draft: "bg-amber-50 text-amber-700 ring-amber-200",
  ended: "bg-ink-100 text-ink-600 ring-ink-200",
  cancelled: "bg-red-50 text-red-700 ring-red-200",
};

/** Screen 27: the organizer's events with counts, filters, search, sorting and row actions. */
export function MyEvents() {
  return (
    <DashboardShell role="organizer">
      <MyEventsBody />
    </DashboardShell>
  );
}

function MyEventsBody() {
  const t = useTranslations("dashboard.events");
  const td = useTranslations("dashboard");
  const locale = useLocale();
  const router = useRouter();

  const [filter, setFilter] = useState<Filter>("all");
  const [q, setQ] = useState("");
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<{ col: SortCol; desc: boolean } | null>(null);
  const [page, setPage] = useState(1);
  const [data, setData] = useState<ListResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ ok: boolean; text: string } | null>(null);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [cancelling, setCancelling] = useState<Row | null>(null);

  // Debounced search
  useEffect(() => {
    const id = window.setTimeout(() => {
      setQuery(q.trim());
      setPage(1);
    }, 300);
    return () => window.clearTimeout(id);
  }, [q]);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    const params = new URLSearchParams({ page: String(page) });
    if (filter !== "all") params.set("status", filter);
    if (query) params.set("q", query);
    if (sort) params.set("sort", `${sort.desc ? "-" : ""}${sort.col}`);
    try {
      setData(await api<ListResponse>(`/organizer/events?${params}`, { locale }));
    } catch (err) {
      setError(err instanceof Error ? err.message : td("retry"));
    } finally {
      setLoading(false);
    }
  }, [page, filter, query, sort, locale, td]);

  useEffect(() => {
    load();
  }, [load]);

  const toggleSort = (col: SortCol) => {
    setSort((s) => (s?.col === col ? (s.desc ? null : { col, desc: true }) : { col, desc: false }));
    setPage(1);
  };

  async function act(row: Row, action: "duplicate" | "unpublish" | "delete" | "cancel") {
    if (action === "cancel") {
      setNotice(null);
      setCancelling(row);
      return;
    }
    if (action === "delete" && !window.confirm(t("confirmDelete", { title: row.title }))) return;
    if (action === "unpublish" && !window.confirm(t("confirmUnpublish", { title: row.title }))) return;
    setNotice(null);
    setBusyId(row.id);
    try {
      if (action === "delete") {
        await api(`/organizer/events/${row.id}`, { method: "DELETE", locale });
        setNotice({ ok: true, text: t("deleted") });
        if (data && data.data.length === 1 && page > 1) setPage(page - 1);
        else await load();
      } else if (action === "duplicate") {
        const res = await api<{ data: OrgEvent }>(`/organizer/events/${row.id}/duplicate`, { method: "POST", locale });
        router.push(`/organizer/events/${res.data.id}/edit?step=1`);
      } else {
        await api(`/organizer/events/${row.id}/unpublish`, { method: "POST", locale });
        setNotice({ ok: true, text: t("unpublished") });
        await load();
      }
    } catch (err) {
      setNotice({ ok: false, text: err instanceof Error ? err.message : "" });
    } finally {
      setBusyId(null);
    }
  }

  const counts = data?.counts;
  const filtered = filter !== "all" || !!query;
  const nf = (n: number) => n.toLocaleString(locale === "en" ? "en-US" : "fr-FR");

  return (
    <div className="space-y-6">
      {cancelling && (
        <CancelEventDialog
          title={cancelling.title}
          sold={cancelling.sold}
          endpoint={`/organizer/events/${cancelling.id}/cancel`}
          onClose={() => setCancelling(null)}
          onDone={async (message) => {
            setCancelling(null);
            setNotice({ ok: true, text: message });
            await load();
          }}
        />
      )}
      <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 text-xs text-ink-500">
        <Home className="size-3.5" aria-hidden />
        <Link href="/organizer" className="hover:text-brand-700">
          {td("organizer.crumb")}
        </Link>
        <ChevronRight className="size-3.5 text-ink-300" aria-hidden />
        <span className="font-semibold text-ink-800">{t("crumb")}</span>
      </nav>

      <section className="relative isolate overflow-hidden rounded-2xl bg-brand-950 px-5 py-6 text-white sm:px-8 sm:py-7">
        <Image src="/images/event-hero-concert.jpg" alt="" fill priority sizes="(min-width: 1024px) 75vw, 100vw" className="-z-10 object-cover object-[70%_center] opacity-70" />
        <div className="absolute inset-0 -z-10 bg-gradient-to-r from-brand-950 from-30% via-brand-950/80 to-brand-900/30" aria-hidden />
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="font-display text-[26px] font-extrabold leading-tight sm:text-4xl">
              {t("titleA")} <span className="bg-gradient-to-r from-fuchsia-400 to-brand-300 bg-clip-text text-transparent">{t("titleB")}</span>
            </h1>
            <p className="mt-1.5 max-w-xl text-sm text-white/85 sm:text-base">{t("sub")}</p>
          </div>
          <Link
            href="/organizer/events/new"
            className="inline-flex h-11 items-center gap-2 rounded-xl bg-white px-5 text-sm font-semibold text-brand-700 shadow-sm transition hover:bg-brand-50"
          >
            <Plus className="size-4" aria-hidden />
            {t("create")}
          </Link>
        </div>
      </section>

      {/* Stats */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-5">
        <Stat icon={CalendarDays} tone="brand" value={counts ? nf(counts.all) : "—"} label={t("stats.all")} />
        <Stat icon={CalendarCheck2} tone="emerald" value={counts ? nf(counts.published) : "—"} label={t("stats.published")} />
        <Stat icon={FilePen} tone="amber" value={counts ? nf(counts.draft) : "—"} label={t("stats.draft")} />
        <Stat icon={CalendarX2} tone="red" value={counts ? nf(counts.cancelled) : "—"} label={t("stats.cancelled")} />
        <Stat icon={Coins} tone="brand" value={data ? formatFcfa(data.revenue, locale) : "—"} label={t("stats.revenue")} hint={t("stats.revenueHint")} className="col-span-2 lg:col-span-1" />
      </div>

      {/* Filters and search */}
      <div className="flex flex-col gap-3 xl:flex-row xl:items-center">
        <div role="tablist" aria-label={t("crumb")} className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1 xl:pb-0">
          {FILTERS.map(({ f, dot }) => {
            const on = filter === f;
            return (
              <button
                key={f}
                type="button"
                role="tab"
                aria-selected={on}
                onClick={() => {
                  setFilter(f);
                  setPage(1);
                }}
                className={cn(
                  "inline-flex h-10 shrink-0 items-center gap-2 rounded-xl px-4 text-sm font-semibold outline-none transition-colors",
                  on ? "bg-brand-600 text-white shadow-sm" : "bg-white text-ink-700 ring-1 ring-ink-200 hover:bg-brand-50 hover:text-brand-700",
                )}
              >
                {dot && <span className={cn("size-2 rounded-full", dot)} aria-hidden />}
                {t(`tabs.${f}`)}
                {counts && <span className={cn("tabular-nums", on ? "text-white/80" : "text-ink-400")}>({counts[f]})</span>}
              </button>
            );
          })}
        </div>
        <label className="relative xl:ml-auto xl:w-72">
          <span className="sr-only">{t("search")}</span>
          <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-ink-400" aria-hidden />
          <input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={t("search")}
            className="h-10 w-full rounded-xl border border-ink-200 bg-white pl-10 pr-3.5 text-sm text-ink-900 outline-none transition-colors placeholder:text-ink-400 hover:border-ink-300 focus:border-brand-500 focus:ring-4 focus:ring-brand-100"
          />
        </label>
      </div>

      {notice && (
        <p role={notice.ok ? "status" : "alert"} className={cn("flex items-center justify-between gap-3 rounded-xl px-4 py-3 text-sm font-medium", notice.ok ? "bg-emerald-50 text-emerald-800" : "bg-red-50 text-red-700")}>
          {notice.text}
          <button type="button" onClick={() => setNotice(null)} aria-label="OK" className="rounded p-1 hover:bg-black/5">
            <X className="size-4" aria-hidden />
          </button>
        </p>
      )}

      {/* List */}
      <section className="relative min-h-[16rem] overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-ink-100">
        {error ? (
          <div className="grid min-h-[16rem] place-items-center p-6 text-center">
            <div>
              <p className="text-sm text-red-700">{error}</p>
              <button type="button" onClick={load} className="mt-3 text-sm font-semibold text-brand-700 hover:underline">
                {td("retry")}
              </button>
            </div>
          </div>
        ) : !data ? (
          <div className="grid min-h-[16rem] place-items-center" role="status">
            <span className="flex items-center gap-2 text-sm text-ink-500">
              <Loader2 className="size-5 animate-spin text-brand-600" aria-hidden />
              {td("loading")}
            </span>
          </div>
        ) : data.data.length === 0 ? (
          <div className="flex min-h-[16rem] flex-col items-center justify-center px-6 py-12 text-center">
            <span className="grid size-14 place-items-center rounded-2xl bg-brand-50 text-brand-600">
              <CalendarDays className="size-7" aria-hidden />
            </span>
            <p className="mt-4 font-display text-lg font-extrabold text-ink-900">{filtered ? t("emptyFilter") : t("empty")}</p>
            {!filtered && <p className="mt-1 max-w-sm text-sm text-ink-500">{t("emptyText")}</p>}
            {filtered ? (
              <button
                type="button"
                onClick={() => {
                  setFilter("all");
                  setQ("");
                }}
                className="mt-5 inline-flex h-10 items-center rounded-xl border border-brand-600 px-5 text-sm font-semibold text-brand-700 hover:bg-brand-50"
              >
                {t("clear")}
              </button>
            ) : (
              <Link href="/organizer/events/new" className="mt-5 inline-flex h-11 items-center gap-2 rounded-xl bg-brand-600 px-5 text-sm font-semibold text-white hover:bg-brand-700">
                <Plus className="size-4" aria-hidden />
                {t("create")}
              </Link>
            )}
          </div>
        ) : (
          <>
            {/* Desktop table */}
            <div className="hidden overflow-x-auto xl:block">
            <table className="w-full table-fixed text-sm">
              <colgroup>
                <col />
                <col className="w-[9.5rem] 2xl:w-[15%]" />
                <col className="w-[9.5rem] 2xl:w-[14%]" />
                <col className="w-[8.5rem] 2xl:w-[11%]" />
                <col className="w-[7.5rem]" />
                <col className="w-[10rem]" />
              </colgroup>
              <thead className="bg-ink-50/70 text-left text-xs font-semibold uppercase tracking-wide text-ink-500">
                <tr>
                  <th className="px-5 py-3">{t("cols.event")}</th>
                  <SortTh col="date" label={t("cols.date")} sort={sort} onSort={toggleSort} t={t} />
                  <SortTh col="tickets" label={t("cols.tickets")} sort={sort} onSort={toggleSort} t={t} />
                  <SortTh col="revenue" label={t("cols.revenue")} sort={sort} onSort={toggleSort} t={t} right />
                  <th className="px-3 py-3">{t("cols.status")}</th>
                  <th className="px-5 py-3 text-right">{t("cols.actions")}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ink-100">
                {data.data.map((r) => (
                  <tr key={r.id} className={cn("transition-colors hover:bg-brand-50/30", busyId === r.id && "opacity-60")}>
                    <td className="px-5 py-3">
                      <div className="min-w-0">
                        <EventCell row={r} />
                      </div>
                    </td>
                    <td className="px-3 py-3 text-ink-700">
                      {r.starts_at ? (
                        <>
                          <span className="block">{shortDate(r.starts_at, locale)}</span>
                          <span className="block text-xs text-ink-500">{formatEventTime(r.starts_at, locale)}</span>
                        </>
                      ) : (
                        t("noDate")
                      )}
                    </td>
                    <td className="px-3 py-3">
                      <Progress sold={r.sold} capacity={r.capacity} nf={nf} />
                    </td>
                    <td className="px-3 py-3 text-right font-semibold tabular-nums text-ink-900">{formatFcfa(r.revenue, locale)}</td>
                    <td className="px-3 py-3">
                      <StatusBadge row={r} />
                    </td>
                    <td className="px-5 py-3">
                      <RowActions row={r} busy={busyId === r.id} onAct={act} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            </div>

            {/* Phone and tablet cards */}
            <ul className="divide-y divide-ink-100 xl:hidden">
              {data.data.map((r) => (
                <li key={r.id} className={cn("p-4", busyId === r.id && "opacity-60")}>
                  <div className="flex items-start gap-3">
                    <div className="min-w-0 flex-1">
                      <EventCell row={r} />
                    </div>
                    <RowActions row={r} busy={busyId === r.id} onAct={act} compact />
                  </div>
                  <div className="mt-3 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-2.5 text-sm">
                    <p className="flex min-w-0 items-center gap-1.5 text-ink-600">
                      <CalendarDays className="size-4 shrink-0 text-brand-500" aria-hidden />
                      <span className="truncate">{r.starts_at ? `${formatEventDate(r.starts_at, locale, false)} · ${formatEventTime(r.starts_at, locale)}` : t("noDate")}</span>
                    </p>
                    <p className="text-right font-semibold tabular-nums text-ink-900">{formatFcfa(r.revenue, locale)}</p>
                    <Progress sold={r.sold} capacity={r.capacity} nf={nf} />
                    <div className="flex items-center justify-end">
                      <StatusBadge row={r} />
                    </div>
                  </div>
                </li>
              ))}
            </ul>

            {/* Pagination */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-ink-100 px-5 py-3.5 text-sm">
              <p className="text-ink-500">{t("showing", { from: data.meta.from ?? 0, to: data.meta.to ?? 0, total: data.meta.total })}</p>
              {data.meta.last_page > 1 && (
                <div className="flex items-center gap-1.5">
                  <PageBtn label={t("prev")} disabled={page <= 1} onClick={() => setPage(page - 1)}>
                    <ChevronLeft className="size-4" aria-hidden />
                  </PageBtn>
                  {Array.from({ length: data.meta.last_page }, (_, i) => i + 1)
                    .filter((n) => n === 1 || n === data.meta.last_page || Math.abs(n - page) <= 1)
                    .map((n, i, arr) => (
                      <span key={n} className="flex items-center gap-1.5">
                        {i > 0 && n - arr[i - 1]! > 1 && <span className="px-1 text-ink-400">…</span>}
                        <PageBtn label={t("page", { n })} on={n === page} onClick={() => setPage(n)}>
                          {n}
                        </PageBtn>
                      </span>
                    ))}
                  <PageBtn label={t("next")} disabled={page >= data.meta.last_page} onClick={() => setPage(page + 1)}>
                    <ChevronRight className="size-4" aria-hidden />
                  </PageBtn>
                </div>
              )}
            </div>
          </>
        )}
        {loading && data && (
          <div className="absolute inset-0 grid place-items-center bg-white/50" aria-hidden>
            <Loader2 className="size-6 animate-spin text-brand-600" />
          </div>
        )}
      </section>

      <section className="flex flex-col gap-3 rounded-2xl bg-brand-50/70 p-5 ring-1 ring-brand-100 lg:flex-row lg:items-center lg:gap-6">
        <h2 className="flex shrink-0 items-center gap-2 font-display text-base font-extrabold text-brand-800">
          <Lightbulb className="size-5 text-amber-500" aria-hidden />
          {t("tips")}
        </h2>
        <ul className="grid flex-1 gap-2 text-sm text-ink-700 md:grid-cols-3">
          {(t.raw("tipsList") as string[]).map((tip) => (
            <li key={tip} className="flex gap-2">
              <span className="mt-2 size-1.5 shrink-0 rounded-full bg-brand-500" aria-hidden />
              {tip}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

const TONES = {
  brand: "bg-brand-50 text-brand-600",
  emerald: "bg-emerald-50 text-emerald-600",
  amber: "bg-amber-50 text-amber-600",
  red: "bg-red-50 text-red-600",
};

function Stat({ icon: Icon, tone, value, label, hint, className }: { icon: LucideIcon; tone: keyof typeof TONES; value: string; label: string; hint?: string; className?: string }) {
  return (
    <div className={cn("flex items-center gap-3 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-ink-100", className)} title={hint}>
      <span className={cn("grid size-11 shrink-0 place-items-center rounded-xl", TONES[tone])}>
        <Icon className="size-5" aria-hidden />
      </span>
      <div className="min-w-0">
        <p className="truncate font-display text-xl font-extrabold tabular-nums text-ink-900">{value}</p>
        <p className="text-xs leading-tight text-ink-500">{label}</p>
      </div>
    </div>
  );
}

function EventCell({ row }: { row: Row }) {
  const tcat = useTranslations("categories");
  const t = useTranslations("dashboard.events");
  const style = categoryStyle(row.category);
  return (
    <div className="flex min-w-0 items-center gap-3">
      <span className={cn("relative h-12 w-20 shrink-0 overflow-hidden rounded-lg bg-gradient-to-br", style.bg)}>
        {row.poster_url ? (
          <Image src={row.poster_url} alt="" fill sizes="80px" className="object-cover" unoptimized />
        ) : style.image ? (
          <Image src={style.image} alt="" fill sizes="80px" className="object-cover opacity-70" />
        ) : null}
      </span>
      <div className="min-w-0">
        <Link href={`/organizer/events/${row.id}/edit?step=${row.status === "draft" ? 5 : 1}`} className="line-clamp-2 font-semibold leading-snug text-ink-900 hover:text-brand-700">
          {row.title}
        </Link>
        <p className="mt-0.5 flex min-w-0 items-center gap-x-2.5 text-xs text-ink-500">
          <span className="shrink-0">{tcat.has(row.category) ? tcat(row.category) : row.category}</span>
          <span className="flex min-w-0 items-center gap-1">
            <MapPin className="size-3 shrink-0" aria-hidden />
            <span className="truncate">{row.venue_name}</span>
          </span>
          {row.visibility !== "public" && (
            <span className="inline-flex shrink-0 items-center gap-1 rounded bg-ink-100 px-1.5 py-px text-[11px] font-medium text-ink-600">
              {row.visibility === "unlisted" ? <Link2 className="size-3" aria-hidden /> : <EyeOff className="size-3" aria-hidden />}
              {t(`visibility.${row.visibility}`)}
            </span>
          )}
        </p>
      </div>
    </div>
  );
}

function Progress({ sold, capacity, nf }: { sold: number; capacity: number; nf: (n: number) => string }) {
  const pct = capacity > 0 ? Math.min(100, Math.round((sold / capacity) * 100)) : 0;
  return (
    <div className="min-w-0">
      <p className="text-sm font-semibold tabular-nums text-ink-900">
        {nf(sold)} <span className="font-normal text-ink-400">/ {nf(capacity)}</span>
      </p>
      <div className="mt-1 flex items-center gap-2">
        <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-ink-100">
          <div className="h-full rounded-full bg-gradient-to-r from-brand-600 to-fuchsia-500" style={{ width: `${pct}%` }} />
        </div>
        <span className="w-8 text-right text-xs tabular-nums text-ink-500">{pct}%</span>
      </div>
    </div>
  );
}

function StatusBadge({ row }: { row: Row }) {
  const t = useTranslations("dashboard.events");
  const s = shownStatus(row);
  return <span className={cn("inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ring-1", STATUS_STYLE[s])}>{t(`status.${s}`)}</span>;
}

function SortTh({
  col,
  label,
  sort,
  onSort,
  t,
  right,
}: {
  col: SortCol;
  label: string;
  sort: { col: SortCol; desc: boolean } | null;
  onSort: (c: SortCol) => void;
  t: ReturnType<typeof useTranslations>;
  right?: boolean;
}) {
  const on = sort?.col === col;
  const Icon = !on ? ArrowUpDown : sort.desc ? ArrowDown : ArrowUp;
  return (
    <th className={cn("px-3 py-3", right && "text-right")} aria-sort={on ? (sort.desc ? "descending" : "ascending") : "none"}>
      <button type="button" onClick={() => onSort(col)} title={t("sort", { col: label })} className={cn("inline-flex items-center gap-1 uppercase tracking-wide hover:text-brand-700", on && "text-brand-700")}>
        {label}
        <Icon className="size-3.5" aria-hidden />
      </button>
    </th>
  );
}

function PageBtn({ label, on, disabled, onClick, children }: { label: string; on?: boolean; disabled?: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      aria-current={on ? "page" : undefined}
      className={cn(
        "grid size-9 place-items-center rounded-lg text-sm font-semibold tabular-nums transition-colors disabled:opacity-40",
        on ? "bg-brand-600 text-white" : "text-ink-700 ring-1 ring-ink-200 hover:bg-brand-50 hover:text-brand-700",
      )}
    >
      {children}
    </button>
  );
}

/** Edit and view icons, plus a menu: duplicate, publish (drafts), back to draft, delete (empty drafts). */
function RowActions({ row, busy, onAct, compact }: { row: Row; busy: boolean; onAct: (r: Row, a: "duplicate" | "unpublish" | "delete" | "cancel") => void; compact?: boolean }) {
  const t = useTranslations("dashboard.events.actions");
  const router = useRouter();
  const [menu, setMenu] = useState<{ top: number; right: number } | null>(null);
  const btn = useRef<HTMLButtonElement>(null);
  const viewable = row.status === "published" && row.visibility !== "private";

  useEffect(() => {
    if (!menu) return;
    const close = () => setMenu(null);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    window.addEventListener("scroll", close, true);
    window.addEventListener("resize", close);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("scroll", close, true);
      window.removeEventListener("resize", close);
      window.removeEventListener("keydown", onKey);
    };
  }, [menu]);

  const open = () => {
    const r = btn.current?.getBoundingClientRect();
    if (!r) return;
    const height = 240;
    const top = r.bottom + 6 + height > window.innerHeight ? Math.max(8, r.top - 6 - height) : r.bottom + 6;
    setMenu({ top, right: window.innerWidth - r.right });
  };

  const iconBtn = "grid size-9 place-items-center rounded-lg text-ink-600 ring-1 ring-ink-200 transition-colors hover:bg-brand-50 hover:text-brand-700 disabled:opacity-50";
  const item = "flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm font-medium text-ink-700 hover:bg-brand-50 hover:text-brand-700";

  return (
    <div className="flex shrink-0 items-center justify-end gap-1.5">
      {!compact && (
        <>
          <Link href={`/organizer/events/${row.id}/edit?step=1`} aria-label={t("edit")} title={t("edit")} className={iconBtn}>
            <Pencil className="size-4" aria-hidden />
          </Link>
          {viewable && (
            <Link href={`/events/${row.slug}`} target="_blank" aria-label={t("view")} title={t("view")} className={iconBtn}>
              <ExternalLink className="size-4" aria-hidden />
            </Link>
          )}
        </>
      )}
      <button ref={btn} type="button" onClick={() => (menu ? setMenu(null) : open())} disabled={busy} aria-haspopup="menu" aria-expanded={!!menu} aria-label={t("more")} title={t("more")} className={iconBtn}>
        {busy ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <MoreHorizontal className="size-4" aria-hidden />}
      </button>
      {menu && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setMenu(null)} aria-hidden />
          <div role="menu" className="fixed z-50 w-56 rounded-xl bg-white p-1.5 shadow-xl ring-1 ring-ink-100" style={{ top: menu.top, right: menu.right }}>
            {compact && (
              <>
                <button role="menuitem" type="button" className={item} onClick={() => router.push(`/organizer/events/${row.id}/edit?step=1`)}>
                  <Pencil className="size-4" aria-hidden />
                  {t("edit")}
                </button>
                {viewable && (
                  <Link role="menuitem" href={`/events/${row.slug}`} target="_blank" className={item} onClick={() => setMenu(null)}>
                    <ExternalLink className="size-4" aria-hidden />
                    {t("view")}
                  </Link>
                )}
              </>
            )}
            <button
              role="menuitem"
              type="button"
              className={item}
              onClick={() => {
                setMenu(null);
                onAct(row, "duplicate");
              }}
            >
              <Copy className="size-4" aria-hidden />
              {t("duplicate")}
            </button>
            {row.status === "draft" && (
              <button role="menuitem" type="button" className={item} onClick={() => router.push(`/organizer/events/${row.id}/edit?step=5`)}>
                <Rocket className="size-4" aria-hidden />
                {t("publish")}
              </button>
            )}
            {row.status === "published" && row.sold === 0 && (
              <button
                role="menuitem"
                type="button"
                className={item}
                onClick={() => {
                  setMenu(null);
                  onAct(row, "unpublish");
                }}
              >
                <Undo2 className="size-4" aria-hidden />
                {t("unpublish")}
              </button>
            )}
            {row.status === "published" && !row.over && (
              <button
                role="menuitem"
                type="button"
                className={cn(item, "text-red-600 hover:bg-red-50 hover:text-red-700")}
                onClick={() => {
                  setMenu(null);
                  onAct(row, "cancel");
                }}
              >
                <CalendarX2 className="size-4" aria-hidden />
                {t("cancel")}
              </button>
            )}
            {row.deletable && (
              <button
                role="menuitem"
                type="button"
                className={cn(item, "text-red-600 hover:bg-red-50 hover:text-red-700")}
                onClick={() => {
                  setMenu(null);
                  onAct(row, "delete");
                }}
              >
                <Trash2 className="size-4" aria-hidden />
                {t("delete")}
              </button>
            )}
          </div>
        </>
      )}
    </div>
  );
}
