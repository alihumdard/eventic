"use client";

import { useCallback, useEffect, useState } from "react";
import Image from "next/image";
import { useLocale, useTranslations } from "next-intl";
import { QRCodeSVG } from "qrcode.react";
import {
  CalendarDays,
  CheckCircle2,
  ChevronRight,
  CircleX,
  Clock3,
  Download,
  Eye,
  FileDown,
  Home,
  Loader2,
  Mail,
  QrCode,
  Search,
  Ticket,
  UserRound,
  Users,
  X,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { API_URL, api, getToken } from "@/lib/api";
import { cn } from "@/lib/cn";
import { categoryStyle } from "@/lib/event-media";
import { DashboardShell } from "../DashboardShell";
import { Block, BuyerCell, DATE, Dialog, FIELD, Pagination, Select, Stat, Tips, dateTime, downloadCsv } from "../list-ui";
import type { ListMeta } from "../list-ui";

type Status = "checked_in" | "not_checked" | "void";
type Row = {
  code: string;
  status: Status;
  name: string;
  email: string | null;
  phone: string | null;
  category: string | null;
  seat_no: string | null;
  order: string;
  channel: "online" | "pos";
  event: { id: number; title: string; category: string; poster_url: string | null };
  checked_in_at: string | null;
  bought_at: string;
};
type Detail = Row & {
  qr: string;
  order_key: string;
  event_starts_at: string | null;
  venue: string | null;
  scans: { result: string; at: string | null; by: string | null; offline: boolean }[];
};
type Stats = { total: number; checked_in: number; not_checked: number; void: number; events: number };
type ListResponse = { data: Row[]; meta: ListMeta; stats: Stats; events: { id: number; title: string; categories: { id: number; name: string }[] }[] };
type Filters = { event: string; category: string; status: string; from: string; to: string };

const EMPTY: Filters = { event: "", category: "", status: "", from: "", to: "" };

const STATUS_STYLE: Record<Status, { cls: string; icon: LucideIcon }> = {
  checked_in: { cls: "bg-emerald-50 text-emerald-700 ring-emerald-200", icon: CheckCircle2 },
  not_checked: { cls: "bg-amber-50 text-amber-700 ring-amber-200", icon: Clock3 },
  void: { cls: "bg-red-50 text-red-700 ring-red-200", icon: CircleX },
};

/** Screen 29: attendees (one per ticket) with check-in status, filters, QR and CSV export. */
export function OrganizerAttendees() {
  return (
    <DashboardShell role="organizer">
      <AttendeesBody />
    </DashboardShell>
  );
}

function AttendeesBody() {
  const t = useTranslations("dashboard.attendees");
  const td = useTranslations("dashboard");
  const locale = useLocale();

  const [filters, setFilters] = useState<Filters>(EMPTY);
  const [q, setQ] = useState("");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [data, setData] = useState<ListResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [detailOpen, setDetailOpen] = useState(false);
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    const id = window.setTimeout(() => {
      setQuery(q.trim());
      setPage(1);
    }, 300);
    return () => window.clearTimeout(id);
  }, [q]);

  const params = useCallback(() => {
    const p = new URLSearchParams();
    for (const [k, v] of Object.entries(filters)) if (v) p.set(k, v);
    if (query) p.set("q", query);
    return p;
  }, [filters, query]);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    const p = params();
    p.set("page", String(page));
    try {
      const res = await api<ListResponse>(`/organizer/attendees?${p}`, { locale });
      setData(res);
      setSelected((s) => (s && res.data.some((r) => r.code === s) ? s : res.data[0]?.code ?? null));
    } catch (err) {
      setError(err instanceof Error ? err.message : td("retry"));
    } finally {
      setLoading(false);
    }
  }, [params, page, locale, td]);

  useEffect(() => {
    load();
  }, [load]);

  const set = (k: keyof Filters, v: string) => {
    setFilters((f) => ({ ...f, [k]: v, ...(k === "event" ? { category: "" } : {}) }));
    setPage(1);
  };

  async function exportCsv() {
    setExporting(true);
    const ok = await downloadCsv(`${API_URL}/organizer/attendees/export?${params()}`, getToken(), locale, `eventic-${t("fileName")}-${new Date().toISOString().slice(0, 10)}.csv`);
    if (!ok) setError(t("exportError"));
    setExporting(false);
  }

  const nf = (n: number) => n.toLocaleString(locale === "en" ? "en-US" : "fr-FR");
  const s = data?.stats;
  const pct = (n: number) => (s && s.total ? `(${((n / s.total) * 100).toLocaleString(locale === "en" ? "en-US" : "fr-FR", { maximumFractionDigits: 1 })} %)` : "");
  const categories = data?.events.find((e) => String(e.id) === filters.event)?.categories ?? [];
  const filtered = Object.values(filters).some(Boolean) || !!query;
  const open = (code: string) => {
    setSelected(code);
    setDetailOpen(true);
  };

  return (
    <div className="space-y-6">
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
        <h1 className="font-display text-[26px] font-extrabold leading-tight sm:text-4xl">{t("title")}</h1>
        <p className="mt-1.5 max-w-xl text-sm text-white/85 sm:text-base">{t("sub")}</p>
      </section>

      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-5">
        <Stat icon={Users} tone="brand" value={s ? nf(s.total) : "—"} label={t("stats.total")} />
        <Stat icon={CheckCircle2} tone="emerald" value={s ? nf(s.checked_in) : "—"} label={t("stats.checkedIn")} sub={s ? pct(s.checked_in) : undefined} />
        <Stat icon={Clock3} tone="amber" value={s ? nf(s.not_checked) : "—"} label={t("stats.notChecked")} sub={s ? pct(s.not_checked) : undefined} />
        <Stat icon={CircleX} tone="red" value={s ? nf(s.void) : "—"} label={t("stats.void")} sub={s ? pct(s.void) : undefined} />
        <Stat icon={Ticket} tone="brand" value={s ? nf(s.events) : "—"} label={t("stats.events", { count: s?.events ?? 0 })} className="col-span-2 lg:col-span-1" />
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3 2xl:grid-cols-[repeat(3,minmax(0,1fr))_minmax(0,1.6fr)_auto]">
        <Select label={t("filters.event")} value={filters.event} onChange={(v) => set("event", v)}>
          <option value="">{t("filters.allEvents")}</option>
          {data?.events.map((e) => (
            <option key={e.id} value={e.id}>
              {e.title}
            </option>
          ))}
        </Select>
        <Select label={t("filters.ticket")} value={filters.category} onChange={(v) => set("category", v)} disabled={!filters.event}>
          <option value="">{filters.event ? t("filters.allTickets") : t("filters.pickEvent")}</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </Select>
        <div className="col-span-2 lg:col-span-1">
          <Select label={t("filters.status")} value={filters.status} onChange={(v) => set("status", v)}>
            <option value="">{t("filters.allStatus")}</option>
            {(["checked_in", "not_checked", "void"] as const).map((st) => (
              <option key={st} value={st}>
                {t(`status.${st}`)}
              </option>
            ))}
          </Select>
        </div>
        <label className="relative col-span-2 lg:col-span-2 2xl:col-span-1">
          <span className="sr-only">{t("search")}</span>
          <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-ink-400" aria-hidden />
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("search")} className={cn(FIELD, "pl-10")} />
        </label>
        <button
          type="button"
          onClick={exportCsv}
          disabled={exporting || !data?.meta.total}
          className="col-span-2 inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-brand-600 bg-white px-4 text-sm font-semibold text-brand-700 transition-colors hover:bg-brand-50 disabled:opacity-50 lg:col-span-1"
        >
          {exporting ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <Download className="size-4" aria-hidden />}
          {t("export")}
        </button>
      </div>
      <div className="-mt-3 flex flex-wrap items-center gap-3 text-sm">
        <span className="flex items-center gap-2 text-ink-500">
          <CalendarDays className="size-4 text-brand-500" aria-hidden />
          {t("filters.period")}
        </span>
        <input type="date" aria-label={t("filters.from")} value={filters.from} max={filters.to || undefined} onChange={(e) => set("from", e.target.value)} className={DATE} />
        <span className="text-ink-400">–</span>
        <input type="date" aria-label={t("filters.to")} value={filters.to} min={filters.from || undefined} onChange={(e) => set("to", e.target.value)} className={DATE} />
        {filtered && (
          <button
            type="button"
            onClick={() => {
              setFilters(EMPTY);
              setQ("");
              setPage(1);
            }}
            className="inline-flex items-center gap-1 font-semibold text-brand-700 hover:underline"
          >
            <X className="size-4" aria-hidden />
            {t("clear")}
          </button>
        )}
      </div>

      <div className="grid items-start gap-6 2xl:grid-cols-[minmax(0,1fr)_320px]">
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
                <Users className="size-7" aria-hidden />
              </span>
              <p className="mt-4 font-display text-lg font-extrabold text-ink-900">{filtered ? t("emptyFilter") : t("empty")}</p>
              {!filtered && <p className="mt-1 max-w-sm text-sm text-ink-500">{t("emptyText")}</p>}
            </div>
          ) : (
            <>
              <div className="hidden overflow-x-auto lg:block">
                <table className="w-full text-sm">
                  <thead className="bg-ink-50/70 text-left text-xs font-semibold uppercase tracking-wide text-ink-500">
                    <tr>
                      <th className="px-4 py-3">{t("cols.attendee")}</th>
                      <th className="px-3 py-3">{t("cols.event")}</th>
                      <th className="px-3 py-3">{t("cols.ticket")}</th>
                      <th className="px-3 py-3">{t("cols.order")}</th>
                      <th className="px-3 py-3">{t("cols.checkin")}</th>
                      <th className="px-3 py-3">{t("cols.status")}</th>
                      <th className="px-4 py-3 text-right">
                        <span className="sr-only">{t("cols.actions")}</span>
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-ink-100">
                    {data.data.map((r) => (
                      <tr key={r.code} onClick={() => setSelected(r.code)} className={cn("cursor-pointer transition-colors hover:bg-brand-50/40", r.code === selected && "bg-brand-50/60")}>
                        <td className="px-4 py-3">
                          <BuyerCell name={r.name} line={r.email ?? r.phone} />
                        </td>
                        <td className="px-3 py-3">
                          <EventCell row={r} />
                        </td>
                        <td className="px-3 py-3">
                          <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-lg bg-brand-50 px-2 py-1 text-xs font-semibold text-brand-700">
                            <Ticket className="size-3.5" aria-hidden />
                            {r.category}
                          </span>
                          {r.seat_no && <span className="mt-1 block text-xs text-ink-500">{t("seat", { seat: r.seat_no })}</span>}
                        </td>
                        <td className="whitespace-nowrap px-3 py-3 font-semibold text-brand-700">#{r.order}</td>
                        <td className="whitespace-nowrap px-3 py-3 text-ink-700">
                          <CheckinTime iso={r.checked_in_at} />
                        </td>
                        <td className="px-3 py-3">
                          <StatusBadge status={r.status} />
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex justify-end gap-1.5">
                            <IconBtn label={t("view", { name: r.name })} onClick={() => open(r.code)}>
                              <Eye className="size-4" aria-hidden />
                            </IconBtn>
                            <IconBtn label={t("qr", { name: r.name })} onClick={() => open(r.code)}>
                              <QrCode className="size-4" aria-hidden />
                            </IconBtn>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <ul className="divide-y divide-ink-100 lg:hidden">
                {data.data.map((r) => (
                  <li key={r.code}>
                    <button type="button" onClick={() => open(r.code)} className="block w-full p-4 text-left transition-colors hover:bg-brand-50/40">
                      <div className="flex items-start justify-between gap-3">
                        <BuyerCell name={r.name} line={r.email ?? r.phone} />
                        <StatusBadge status={r.status} />
                      </div>
                      <p className="mt-2.5 line-clamp-1 text-sm font-semibold text-ink-900">{r.event.title}</p>
                      <p className="mt-0.5 text-xs text-ink-500">
                        {r.category}
                        {r.seat_no ? ` · ${t("seat", { seat: r.seat_no })}` : ""} · #{r.order}
                      </p>
                      {r.checked_in_at && (
                        <p className="mt-1.5 text-xs font-medium text-emerald-700">
                          {t("checkedAt", { time: `${dateTime(r.checked_in_at, locale).date} ${dateTime(r.checked_in_at, locale).time}` })}
                        </p>
                      )}
                    </button>
                  </li>
                ))}
              </ul>

              <Pagination meta={data.meta} page={page} setPage={setPage} showing={t("showing", { from: data.meta.from ?? 0, to: data.meta.to ?? 0, total: data.meta.total })} />
            </>
          )}
          {loading && data && (
            <div className="absolute inset-0 grid place-items-center bg-white/50" aria-hidden>
              <Loader2 className="size-6 animate-spin text-brand-600" />
            </div>
          )}
        </section>

        <aside className="hidden space-y-6 2xl:block">
          <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-ink-100">
            <h2 className="flex items-center gap-2 font-display text-base font-extrabold text-ink-900">
              <UserRound className="size-5 text-brand-600" aria-hidden />
              {t("detail.title")}
            </h2>
            {selected ? <AttendeeSummary code={selected} onOpen={() => setDetailOpen(true)} /> : <p className="mt-3 text-sm text-ink-500">{t("detail.none")}</p>}
          </section>
          {s && <CheckinSummary stats={s} />}
        </aside>
      </div>

      <div className="2xl:hidden">{s && <CheckinSummary stats={s} />}</div>

      <Tips title={t("tips")} tips={t.raw("tipsList") as string[]} />

      {detailOpen && selected && <AttendeeDialog code={selected} onClose={() => setDetailOpen(false)} />}
    </div>
  );
}

function IconBtn({ label, onClick, children }: { label: string; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
      aria-label={label}
      title={label}
      className="grid size-9 place-items-center rounded-lg text-ink-600 ring-1 ring-ink-200 transition-colors hover:bg-brand-50 hover:text-brand-700"
    >
      {children}
    </button>
  );
}

function CheckinTime({ iso }: { iso: string | null }) {
  const locale = useLocale();
  if (!iso) return <span className="text-ink-400">—</span>;
  const dt = dateTime(iso, locale);
  return (
    <span className="flex items-center gap-1.5">
      <CheckCircle2 className="size-4 text-emerald-600" aria-hidden />
      <span>
        <span className="block">{dt.date}</span>
        <span className="block text-xs text-ink-500">{dt.time}</span>
      </span>
    </span>
  );
}

function EventCell({ row }: { row: Row }) {
  const style = categoryStyle(row.event.category);
  return (
    <div className="flex min-w-0 items-center gap-2.5">
      <span className={cn("relative h-9 w-14 shrink-0 overflow-hidden rounded-md bg-gradient-to-br", style.bg)}>
        {row.event.poster_url ? (
          <Image src={row.event.poster_url} alt="" fill sizes="56px" className="object-cover" unoptimized />
        ) : style.image ? (
          <Image src={style.image} alt="" fill sizes="56px" className="object-cover opacity-70" />
        ) : null}
      </span>
      <p className="line-clamp-2 max-w-[14rem] font-semibold leading-snug text-ink-900">{row.event.title}</p>
    </div>
  );
}

function StatusBadge({ status }: { status: Status }) {
  const t = useTranslations("dashboard.attendees.status");
  const { cls, icon: Icon } = STATUS_STYLE[status];
  return (
    <span className={cn("inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ring-1", cls)}>
      <Icon className="size-3.5" aria-hidden />
      {t(status)}
    </span>
  );
}

const cache = new Map<string, Detail>();
function useAttendee(code: string) {
  const locale = useLocale();
  const [item, setItem] = useState<Detail | null>(cache.get(code) ?? null);
  const [error, setError] = useState(false);
  useEffect(() => {
    let live = true;
    setError(false);
    setItem(cache.get(code) ?? null);
    api<{ data: Detail }>(`/organizer/attendees/${code}`, { locale })
      .then((r) => {
        cache.set(code, r.data);
        if (live) setItem(r.data);
      })
      .catch(() => live && setError(true));
    return () => {
      live = false;
    };
  }, [code, locale]);
  return { item, error };
}

function AttendeeSummary({ code, onOpen }: { code: string; onOpen: () => void }) {
  const t = useTranslations("dashboard.attendees");
  const locale = useLocale();
  const { item, error } = useAttendee(code);
  if (error) return <p className="mt-3 text-sm text-red-700">{t("detail.error")}</p>;
  if (!item) return <Loader2 className="mt-4 size-5 animate-spin text-brand-600" aria-label={t("detail.title")} />;
  const rows: [string, string][] = [
    [t("detail.order"), `#${item.order}`],
    [t("detail.event"), item.event.title],
    [t("detail.ticket"), `${item.category ?? ""}${item.seat_no ? ` · ${item.seat_no}` : ""}`],
    [t("detail.email"), item.email ?? "—"],
    [t("detail.checkin"), item.checked_in_at ? `${dateTime(item.checked_in_at, locale).date} ${dateTime(item.checked_in_at, locale).time}` : "—"],
  ];
  return (
    <>
      <div className="mt-4 flex items-center justify-between gap-2">
        <BuyerCell name={item.name} />
        <StatusBadge status={item.status} />
      </div>
      <dl className="mt-4 space-y-2 text-sm">
        {rows.map(([k, v]) => (
          <div key={k} className="grid grid-cols-[6.5rem_minmax(0,1fr)] gap-2">
            <dt className="font-medium text-ink-500">{k}</dt>
            <dd className="min-w-0 break-words font-semibold text-ink-900">{v}</dd>
          </div>
        ))}
      </dl>
      <button
        type="button"
        onClick={onOpen}
        className="mt-5 inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl border border-brand-600 text-sm font-semibold text-brand-700 transition-colors hover:bg-brand-50"
      >
        {t("detail.full")}
        <ChevronRight className="size-4" aria-hidden />
      </button>
    </>
  );
}

/** Donut of the check-in rate, with the three counts. */
function CheckinSummary({ stats }: { stats: Stats }) {
  const t = useTranslations("dashboard.attendees");
  const locale = useLocale();
  const nf = (n: number) => n.toLocaleString(locale === "en" ? "en-US" : "fr-FR");
  const valid = stats.total - stats.void;
  const rate = valid > 0 ? stats.checked_in / valid : 0;
  const r = 42;
  const c = 2 * Math.PI * r;
  return (
    <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-ink-100">
      <h2 className="flex items-center gap-2 font-display text-base font-extrabold text-ink-900">
        <CheckCircle2 className="size-5 text-brand-600" aria-hidden />
        {t("summary.title")}
      </h2>
      <div className="mt-4 flex items-center gap-5">
        <div className="relative size-28 shrink-0">
          <svg viewBox="0 0 100 100" className="size-full -rotate-90" aria-hidden>
            <circle cx="50" cy="50" r={r} fill="none" strokeWidth="11" className="stroke-amber-400/70" />
            <circle cx="50" cy="50" r={r} fill="none" strokeWidth="11" strokeLinecap="round" className="stroke-brand-600" strokeDasharray={`${c * rate} ${c}`} />
          </svg>
          <div className="absolute inset-0 grid place-items-center text-center">
            <div>
              <p className="font-display text-lg font-extrabold tabular-nums text-ink-900">{Math.round(rate * 1000) / 10} %</p>
              <p className="text-[11px] leading-tight text-ink-500">{t("summary.rate")}</p>
            </div>
          </div>
        </div>
        <ul className="min-w-0 flex-1 space-y-2 text-sm">
          {(
            [
              ["bg-brand-600", t("status.checked_in"), stats.checked_in],
              ["bg-amber-400", t("status.not_checked"), stats.not_checked],
              ["bg-red-500", t("status.void"), stats.void],
            ] as const
          ).map(([dot, label, n]) => (
            <li key={label} className="flex items-center gap-2">
              <span className={cn("size-2.5 shrink-0 rounded-full", dot)} aria-hidden />
              <span className="min-w-0 flex-1 truncate text-ink-700">{label}</span>
              <span className="font-semibold tabular-nums text-ink-900">{nf(n)}</span>
            </li>
          ))}
          <li className="flex items-center justify-between gap-2 border-t border-ink-100 pt-2 font-semibold text-ink-900">
            <span>{t("summary.total")}</span>
            <span className="tabular-nums">{nf(stats.total)}</span>
          </li>
        </ul>
      </div>
      <p className="mt-3 text-xs text-ink-500">{t("summary.note")}</p>
    </section>
  );
}

function AttendeeDialog({ code, onClose }: { code: string; onClose: () => void }) {
  const t = useTranslations("dashboard.attendees");
  const locale = useLocale();
  const { item, error } = useAttendee(code);
  const [resend, setResend] = useState<{ busy: boolean; ok?: string; error?: string }>({ busy: false });

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [onClose]);

  async function sendAgain() {
    if (!item) return;
    setResend({ busy: true });
    try {
      const r = await api<{ message: string }>(`/orders/${item.order}/resend?key=${item.order_key}`, { method: "POST", locale });
      setResend({ busy: false, ok: r.message });
    } catch {
      setResend({ busy: false, error: t("detail.resendError") });
    }
  }

  return (
    <Dialog labelledBy="attendee-title" onClose={onClose}>
      <div className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-ink-100 bg-white px-5 py-4 sm:px-6">
        <div className="min-w-0">
          <h2 id="attendee-title" className="truncate font-display text-lg font-extrabold text-ink-900">
            {item?.name ?? t("detail.title")}
          </h2>
          {item && <p className="truncate text-sm text-ink-500">{item.event.title}</p>}
        </div>
        <button type="button" onClick={onClose} aria-label={t("detail.close")} className="grid size-9 shrink-0 place-items-center rounded-lg text-ink-500 hover:bg-ink-100">
          <X className="size-5" aria-hidden />
        </button>
      </div>

      {error ? (
        <p className="p-6 text-sm text-red-700">{t("detail.error")}</p>
      ) : !item ? (
        <div className="grid h-48 place-items-center">
          <Loader2 className="size-6 animate-spin text-brand-600" aria-hidden />
        </div>
      ) : (
        <div className="space-y-5 p-5 sm:p-6">
          <div className="grid gap-5 sm:grid-cols-[auto_minmax(0,1fr)]">
            <div className="flex flex-col items-center gap-2 rounded-2xl bg-white p-4 ring-1 ring-ink-100">
              <div className={cn(item.status === "void" && "opacity-30")}>
                <QRCodeSVG value={item.qr} size={148} level="M" role="img" aria-label={t("detail.qrAlt", { code: item.code })} />
              </div>
              <p className="font-mono text-sm font-bold tracking-wider text-ink-900">{item.code}</p>
              <StatusBadge status={item.status} />
            </div>
            <dl className="grid content-start gap-2.5 text-sm">
              {(
                [
                  [t("detail.ticket"), `${item.category ?? ""}${item.seat_no ? ` · ${t("seat", { seat: item.seat_no })}` : ""}`],
                  [t("detail.order"), `#${item.order} · ${t(`channel.${item.channel}`)}`],
                  [t("detail.email"), item.email ?? "—"],
                  [t("detail.phone"), item.phone ?? "—"],
                  [t("detail.bought"), `${dateTime(item.bought_at, locale).date} ${dateTime(item.bought_at, locale).time}`],
                  [t("detail.checkin"), item.checked_in_at ? `${dateTime(item.checked_in_at, locale).date} ${dateTime(item.checked_in_at, locale).time}` : t("detail.notYet")],
                ] as const
              ).map(([k, v]) => (
                <div key={k} className="grid grid-cols-[7.5rem_minmax(0,1fr)] gap-2">
                  <dt className="text-ink-500">{k}</dt>
                  <dd className="min-w-0 break-words font-semibold text-ink-900">{v}</dd>
                </div>
              ))}
            </dl>
          </div>

          <div className="flex flex-col gap-2 sm:flex-row">
            <a
              href={`${API_URL}/orders/${item.order}/tickets.pdf?key=${item.order_key}&inline=1`}
              target="_blank"
              rel="noopener"
              className="inline-flex h-11 items-center sm:flex-1 justify-center gap-2 rounded-xl bg-brand-600 px-4 text-sm font-semibold text-white hover:bg-brand-700"
            >
              <FileDown className="size-4" aria-hidden />
              {t("detail.pdf")}
            </a>
            {item.email && (
              <button
                type="button"
                onClick={sendAgain}
                disabled={resend.busy}
                className="inline-flex h-11 items-center sm:flex-1 justify-center gap-2 rounded-xl border border-brand-600 px-4 text-sm font-semibold text-brand-700 hover:bg-brand-50 disabled:opacity-60"
              >
                {resend.busy ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <Mail className="size-4" aria-hidden />}
                {t("detail.resend")}
              </button>
            )}
          </div>
          {(resend.ok || resend.error) && (
            <p role="status" className={cn("text-center text-sm", resend.ok ? "text-emerald-700" : "text-red-600")}>
              {resend.ok ?? resend.error}
            </p>
          )}

          <Block title={t("detail.scans")}>
            {item.scans.length === 0 ? (
              <p className="text-ink-500">{t("detail.noScans")}</p>
            ) : (
              <ul className="divide-y divide-ink-100">
                {item.scans.map((sc, i) => (
                  <li key={i} className="flex flex-wrap items-center justify-between gap-2 py-2">
                    <span className="text-ink-800">
                      {sc.at ? `${dateTime(sc.at, locale).date} ${dateTime(sc.at, locale).time}` : "—"}
                      {sc.by && <span className="text-ink-500"> · {sc.by}</span>}
                      {sc.offline && <span className="text-ink-500"> · {t("detail.offline")}</span>}
                    </span>
                    <span className={cn("rounded-full px-2 py-0.5 text-[11px] font-semibold", sc.result === "valid" ? "bg-emerald-100 text-emerald-700" : "bg-amber-100 text-amber-700")}>
                      {t.has(`scan.${sc.result}`) ? t(`scan.${sc.result}`) : sc.result}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </Block>
        </div>
      )}
    </Dialog>
  );
}
