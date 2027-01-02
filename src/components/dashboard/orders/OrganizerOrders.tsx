"use client";

import { useCallback, useEffect, useState } from "react";
import Image from "next/image";
import { useLocale, useTranslations } from "next-intl";
import {
  BarChart3,
  CalendarDays,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  CircleX,
  Clock3,
  Coins,
  Download,
  Eye,
  Home,
  Lightbulb,
  Loader2,
  Search,
  Store,
  Ticket,
  X,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { API_URL, api, getToken } from "@/lib/api";
import { cn } from "@/lib/cn";
import { categoryStyle } from "@/lib/event-media";
import { formatFcfa } from "@/lib/format";
import { PAYMENT_PROVIDERS } from "@/components/PaymentLogos";
import { DashboardShell } from "../DashboardShell";

type Status = "pending" | "paid" | "failed" | "expired" | "cancelled" | "refunded";
type Row = {
  reference: string;
  status: Status;
  channel: "online" | "pos";
  buyer: { name: string; email: string | null; phone: string | null };
  event: { id: number; title: string; category: string; poster_url: string | null };
  ticket_types: string[];
  quantity: number;
  subtotal: number;
  created_at: string;
};
type Detail = Row & {
  items: { name: string; quantity: number; unit_price: number; line_total: number }[];
  service_fee: number;
  total: number;
  commission_rate: number;
  commission: number;
  net: number;
  paid_at: string | null;
  sold_by: string | null;
  tickets: { code: string; category: string; seat_no: string | null; holder_name: string | null; status: string }[];
  payments: { reference: string; provider: string; method: string; amount: number; status: string; phone: string | null; at: string }[];
};
type Stats = { total: number; paid: number; pending: number; cancelled: number; revenue: number; commission: number };
type ListResponse = {
  data: Row[];
  meta: { current_page: number; last_page: number; total: number; from: number | null; to: number | null };
  stats: Stats;
  events: { id: number; title: string; categories: { id: number; name: string }[] }[];
};
type Filters = { event: string; category: string; status: string; channel: string; from: string; to: string };

const EMPTY: Filters = { event: "", category: "", status: "", channel: "", from: "", to: "" };

const STATUS_STYLE: Record<Status, { cls: string; icon: LucideIcon }> = {
  paid: { cls: "bg-emerald-50 text-emerald-700 ring-emerald-200", icon: CheckCircle2 },
  pending: { cls: "bg-amber-50 text-amber-700 ring-amber-200", icon: Clock3 },
  failed: { cls: "bg-red-50 text-red-700 ring-red-200", icon: CircleX },
  expired: { cls: "bg-ink-100 text-ink-600 ring-ink-200", icon: CircleX },
  cancelled: { cls: "bg-red-50 text-red-700 ring-red-200", icon: CircleX },
  refunded: { cls: "bg-sky-50 text-sky-700 ring-sky-200", icon: Coins },
};

const dateTime = (iso: string, locale: string) => {
  const d = new Date(iso);
  const tag = locale === "en" ? "en-GB" : "fr-FR";
  return {
    date: new Intl.DateTimeFormat(tag, { day: "numeric", month: "short", year: "numeric", timeZone: "Africa/Niamey" }).format(d),
    time: new Intl.DateTimeFormat(tag, { hour: "2-digit", minute: "2-digit", timeZone: "Africa/Niamey" }).format(d),
  };
};

const initials = (name: string) =>
  name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]!.toUpperCase()).join("") || "?";

/** Screen 28: bookings and orders of the organizer's events, with filters, details and CSV export. */
export function OrganizerOrders() {
  return (
    <DashboardShell role="organizer">
      <OrdersBody />
    </DashboardShell>
  );
}

function OrdersBody() {
  const t = useTranslations("dashboard.orders");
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
      const res = await api<ListResponse>(`/organizer/orders?${p}`, { locale });
      setData(res);
      setSelected((s) => (s && res.data.some((r) => r.reference === s) ? s : res.data[0]?.reference ?? null));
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
    try {
      const res = await fetch(`${API_URL}/organizer/orders/export?${params()}`, {
        headers: { Authorization: `Bearer ${getToken() ?? ""}`, "X-Locale": locale },
      });
      if (!res.ok) throw new Error(String(res.status));
      const url = URL.createObjectURL(await res.blob());
      const a = Object.assign(document.createElement("a"), { href: url, download: `eventic-${t("fileName")}-${new Date().toISOString().slice(0, 10)}.csv` });
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      setError(t("exportError"));
    } finally {
      setExporting(false);
    }
  }

  const nf = (n: number) => n.toLocaleString(locale === "en" ? "en-US" : "fr-FR");
  const s = data?.stats;
  const categories = data?.events.find((e) => String(e.id) === filters.event)?.categories ?? [];
  const filtered = Object.values(filters).some(Boolean) || !!query;
  const open = (ref: string) => {
    setSelected(ref);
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
        <h1 className="font-display text-[26px] font-extrabold leading-tight sm:text-4xl">
          {t("titleA")} <span className="bg-gradient-to-r from-fuchsia-400 to-brand-300 bg-clip-text text-transparent">{t("titleB")}</span>
        </h1>
        <p className="mt-1.5 max-w-xl text-sm text-white/85 sm:text-base">{t("sub")}</p>
      </section>

      {/* Stats */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-5">
        <Stat icon={Ticket} tone="brand" value={s ? nf(s.total) : "—"} label={t("stats.total")} />
        <Stat icon={CheckCircle2} tone="emerald" value={s ? nf(s.paid) : "—"} label={t("stats.paid")} />
        <Stat icon={Clock3} tone="amber" value={s ? nf(s.pending) : "—"} label={t("stats.pending")} />
        <Stat icon={CircleX} tone="red" value={s ? nf(s.cancelled) : "—"} label={t("stats.cancelled")} hint={t("stats.cancelledHint")} />
        <Stat icon={Coins} tone="brand" value={s ? formatFcfa(s.revenue, locale) : "—"} label={t("stats.revenue")} hint={t("stats.revenueHint")} className="col-span-2 lg:col-span-1" />
      </div>

      {/* Filters */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 2xl:grid-cols-[repeat(4,minmax(0,1fr))_minmax(0,1.6fr)_auto]">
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
        <Select label={t("filters.status")} value={filters.status} onChange={(v) => set("status", v)}>
          <option value="">{t("filters.allStatus")}</option>
          {(["paid", "pending", "cancelled", "refunded"] as const).map((st) => (
            <option key={st} value={st}>
              {t(`filters.statuses.${st}`)}
            </option>
          ))}
        </Select>
        <Select label={t("filters.channel")} value={filters.channel} onChange={(v) => set("channel", v)}>
          <option value="">{t("filters.allChannels")}</option>
          <option value="online">{t("channel.online")}</option>
          <option value="pos">{t("channel.pos")}</option>
        </Select>
        <label className="relative col-span-2 lg:col-span-3 2xl:col-span-1">
          <span className="sr-only">{t("search")}</span>
          <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-ink-400" aria-hidden />
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("search")} className={cn(FIELD, "pl-10")} />
        </label>
        <button
          type="button"
          onClick={exportCsv}
          disabled={exporting || !data?.meta.total}
          className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-brand-600 bg-white px-4 text-sm font-semibold text-brand-700 transition-colors hover:bg-brand-50 disabled:opacity-50 col-span-2 lg:col-span-1"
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
                <Ticket className="size-7" aria-hidden />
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
                      <th className="px-4 py-3">{t("cols.order")}</th>
                      <th className="px-3 py-3">{t("cols.buyer")}</th>
                      <th className="px-3 py-3">{t("cols.event")}</th>
                      <th className="px-3 py-3 text-center">{t("cols.qty")}</th>
                      <th className="px-3 py-3 text-right">{t("cols.amount")}</th>
                      <th className="px-3 py-3">{t("cols.status")}</th>
                      <th className="px-3 py-3">{t("cols.date")}</th>
                      <th className="px-4 py-3 text-right">
                        <span className="sr-only">{t("cols.actions")}</span>
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-ink-100">
                    {data.data.map((r) => {
                      const dt = dateTime(r.created_at, locale);
                      const on = r.reference === selected;
                      return (
                        <tr key={r.reference} onClick={() => setSelected(r.reference)} className={cn("cursor-pointer transition-colors hover:bg-brand-50/40", on && "bg-brand-50/60")}>
                          <td className="whitespace-nowrap px-4 py-3">
                            <span className="font-bold text-brand-700">#{r.reference}</span>
                            {r.channel === "pos" && (
                              <span className="mt-0.5 flex items-center gap-1 text-[11px] font-medium text-ink-500">
                                <Store className="size-3" aria-hidden />
                                {t("channel.pos")}
                              </span>
                            )}
                          </td>
                          <td className="px-3 py-3">
                            <BuyerCell buyer={r.buyer} />
                          </td>
                          <td className="px-3 py-3">
                            <EventCell row={r} />
                          </td>
                          <td className="px-3 py-3 text-center font-semibold tabular-nums">{r.quantity}</td>
                          <td className="whitespace-nowrap px-3 py-3 text-right font-semibold tabular-nums text-ink-900">{formatFcfa(r.subtotal, locale)}</td>
                          <td className="px-3 py-3">
                            <StatusBadge status={r.status} />
                          </td>
                          <td className="whitespace-nowrap px-3 py-3 text-ink-700">
                            <span className="block">{dt.date}</span>
                            <span className="block text-xs text-ink-500">{dt.time}</span>
                          </td>
                          <td className="px-4 py-3 text-right">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                open(r.reference);
                              }}
                              aria-label={t("view", { ref: r.reference })}
                              title={t("view", { ref: r.reference })}
                              className="grid size-9 place-items-center rounded-lg text-ink-600 ring-1 ring-ink-200 transition-colors hover:bg-brand-50 hover:text-brand-700"
                            >
                              <Eye className="size-4" aria-hidden />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Phone and tablet cards */}
              <ul className="divide-y divide-ink-100 lg:hidden">
                {data.data.map((r) => {
                  const dt = dateTime(r.created_at, locale);
                  return (
                    <li key={r.reference}>
                      <button type="button" onClick={() => open(r.reference)} className="block w-full p-4 text-left transition-colors hover:bg-brand-50/40">
                        <div className="flex items-start justify-between gap-3">
                          <BuyerCell buyer={r.buyer} />
                          <StatusBadge status={r.status} />
                        </div>
                        <p className="mt-2.5 line-clamp-1 text-sm font-semibold text-ink-900">{r.event.title}</p>
                        <p className="mt-0.5 text-xs text-ink-500">
                          #{r.reference} · {r.ticket_types.join(", ")} × {r.quantity} · {dt.date} {dt.time}
                        </p>
                        <p className="mt-2 font-display text-base font-extrabold tabular-nums text-ink-900">{formatFcfa(r.subtotal, locale)}</p>
                      </button>
                    </li>
                  );
                })}
              </ul>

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

        {/* Side: selected order + analytics (wide screens) */}
        <aside className="hidden space-y-6 2xl:block">
          <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-ink-100">
            <h2 className="flex items-center gap-2 font-display text-base font-extrabold text-ink-900">
              <Ticket className="size-5 text-brand-600" aria-hidden />
              {t("detail.title")}
            </h2>
            {selected ? <OrderSummary reference={selected} onOpen={() => setDetailOpen(true)} /> : <p className="mt-3 text-sm text-ink-500">{t("detail.none")}</p>}
          </section>
          {s && <Analytics stats={s} />}
        </aside>
      </div>

      <div className="2xl:hidden">{s && <Analytics stats={s} />}</div>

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

      {detailOpen && selected && <OrderDialog reference={selected} onClose={() => setDetailOpen(false)} />}
    </div>
  );
}

const DATE =
  "h-10 rounded-xl border border-ink-200 bg-white px-3 text-sm text-ink-900 outline-none transition-colors hover:border-ink-300 focus:border-brand-500 focus:ring-4 focus:ring-brand-100";

const FIELD =
  "h-11 w-full rounded-xl border border-ink-200 bg-white px-3.5 text-sm text-ink-900 outline-none transition-colors placeholder:text-ink-400 hover:border-ink-300 focus:border-brand-500 focus:ring-4 focus:ring-brand-100 disabled:bg-ink-50 disabled:text-ink-400";

function Select({ label, value, onChange, disabled, children }: { label: string; value: string; onChange: (v: string) => void; disabled?: boolean; children: React.ReactNode }) {
  return (
    <label className="block min-w-0">
      <span className="sr-only">{label}</span>
      <select value={value} onChange={(e) => onChange(e.target.value)} disabled={disabled} className={cn(FIELD, "truncate pr-8")}>
        {children}
      </select>
    </label>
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

function BuyerCell({ buyer }: { buyer: Row["buyer"] }) {
  return (
    <div className="flex min-w-0 items-center gap-2.5">
      <span className="grid size-9 shrink-0 place-items-center rounded-full bg-brand-100 text-xs font-bold text-brand-700" aria-hidden>
        {initials(buyer.name)}
      </span>
      <div className="min-w-0">
        <p className="truncate font-semibold text-ink-900">{buyer.name}</p>
        <p className="truncate text-xs text-ink-500">{buyer.email ?? buyer.phone ?? ""}</p>
      </div>
    </div>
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
      <div className="min-w-0">
        <p className="line-clamp-1 max-w-[14rem] font-semibold leading-snug text-ink-900">{row.event.title}</p>
        <p className="truncate text-xs text-ink-500">{row.ticket_types.join(", ")}</p>
      </div>
    </div>
  );
}

function StatusBadge({ status }: { status: Status }) {
  const t = useTranslations("dashboard.orders.status");
  const { cls, icon: Icon } = STATUS_STYLE[status] ?? STATUS_STYLE.pending;
  return (
    <span className={cn("inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ring-1", cls)}>
      <Icon className="size-3.5" aria-hidden />
      {t(status)}
    </span>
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

/** Loads one order (cached per reference for the session of the page). */
const cache = new Map<string, Detail>();
function useOrder(reference: string) {
  const locale = useLocale();
  const [order, setOrder] = useState<Detail | null>(cache.get(reference) ?? null);
  const [error, setError] = useState(false);
  useEffect(() => {
    let live = true;
    setError(false);
    setOrder(cache.get(reference) ?? null);
    api<{ data: Detail }>(`/organizer/orders/${reference}`, { locale })
      .then((r) => {
        cache.set(reference, r.data);
        if (live) setOrder(r.data);
      })
      .catch(() => live && setError(true));
    return () => {
      live = false;
    };
  }, [reference, locale]);
  return { order, error };
}

function OrderSummary({ reference, onOpen }: { reference: string; onOpen: () => void }) {
  const t = useTranslations("dashboard.orders");
  const locale = useLocale();
  const { order, error } = useOrder(reference);
  if (error) return <p className="mt-3 text-sm text-red-700">{t("detail.error")}</p>;
  if (!order) return <Loader2 className="mt-4 size-5 animate-spin text-brand-600" aria-label={t("detail.title")} />;
  const rows: [string, React.ReactNode][] = [
    [t("detail.order"), `#${order.reference}`],
    [t("detail.buyer"), order.buyer.name],
    [t("detail.event"), order.event.title],
    [t("detail.tickets"), order.items.map((i) => `${i.name} × ${i.quantity}`).join(", ")],
    [t("detail.amount"), formatFcfa(order.subtotal, locale)],
    [t("detail.status"), <StatusBadge key="s" status={order.status} />],
  ];
  return (
    <>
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

function Analytics({ stats }: { stats: Stats }) {
  const t = useTranslations("dashboard.orders");
  const locale = useLocale();
  const pct = (n: number) => (stats.total ? `${((n / stats.total) * 100).toLocaleString(locale === "en" ? "en-US" : "fr-FR", { maximumFractionDigits: 1 })} %` : "0 %");
  const nf = (n: number) => n.toLocaleString(locale === "en" ? "en-US" : "fr-FR");
  const lines: [string, string, string, string][] = [
    ["bg-emerald-500", t("analytics.paid"), nf(stats.paid), pct(stats.paid)],
    ["bg-amber-500", t("analytics.pending"), nf(stats.pending), pct(stats.pending)],
    ["bg-red-500", t("analytics.cancelled"), nf(stats.cancelled), pct(stats.cancelled)],
  ];
  return (
    <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-ink-100">
      <h2 className="flex items-center gap-2 font-display text-base font-extrabold text-ink-900">
        <BarChart3 className="size-5 text-brand-600" aria-hidden />
        {t("analytics.title")}
      </h2>
      <div className="mt-4 flex h-2.5 overflow-hidden rounded-full bg-ink-100" aria-hidden>
        {stats.total > 0 && (
          <>
            <span className="bg-emerald-500" style={{ width: `${(stats.paid / stats.total) * 100}%` }} />
            <span className="bg-amber-500" style={{ width: `${(stats.pending / stats.total) * 100}%` }} />
            <span className="bg-red-500" style={{ width: `${(stats.cancelled / stats.total) * 100}%` }} />
          </>
        )}
      </div>
      <ul className="mt-4 space-y-2.5 text-sm">
        {lines.map(([dot, label, n, p]) => (
          <li key={label} className="flex items-center gap-2.5">
            <span className={cn("size-2.5 shrink-0 rounded-full", dot)} aria-hidden />
            <span className="flex-1 text-ink-700">{label}</span>
            <span className="font-semibold tabular-nums text-ink-900">{n}</span>
            <span className="w-14 text-right text-xs tabular-nums text-ink-500">{p}</span>
          </li>
        ))}
        <li className="flex items-center gap-2.5 border-t border-ink-100 pt-2.5">
          <span className="size-2.5 shrink-0 rounded-full bg-brand-600" aria-hidden />
          <span className="flex-1 text-ink-700">{t("analytics.revenue")}</span>
          <span className="font-bold tabular-nums text-ink-900">{formatFcfa(stats.revenue, locale)}</span>
        </li>
        <li className="flex items-center gap-2.5">
          <span className="size-2.5 shrink-0" aria-hidden />
          <span className="flex-1 text-xs text-ink-500">{t("analytics.commission")}</span>
          <span className="text-xs tabular-nums text-ink-500">−{formatFcfa(stats.commission, locale)}</span>
        </li>
      </ul>
    </section>
  );
}

/** Full order: buyer, lines, money (commission and net), tickets and payment attempts. */
function OrderDialog({ reference, onClose }: { reference: string; onClose: () => void }) {
  const t = useTranslations("dashboard.orders");
  const tp = useTranslations("dashboard.orders.payment");
  const locale = useLocale();
  const { order, error } = useOrder(reference);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [onClose]);

  const provider = (key: string) => (key === "cash" ? tp("cash") : PAYMENT_PROVIDERS.find((p) => p.key === key)?.label ?? key);

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-6" role="dialog" aria-modal="true" aria-labelledby="order-title">
      <div className="absolute inset-0 bg-black/50 backdrop-blur-[2px]" onClick={onClose} aria-hidden />
      <div className="relative max-h-[92svh] w-full max-w-2xl overflow-y-auto rounded-t-3xl bg-white shadow-2xl sm:rounded-3xl">
        <div className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-ink-100 bg-white px-5 py-4 sm:px-6">
          <div className="min-w-0">
            <h2 id="order-title" className="font-display text-lg font-extrabold text-ink-900">
              #{reference}
            </h2>
            {order && <p className="truncate text-sm text-ink-500">{order.event.title}</p>}
          </div>
          <button type="button" onClick={onClose} aria-label={t("detail.close")} className="grid size-9 shrink-0 place-items-center rounded-lg text-ink-500 hover:bg-ink-100">
            <X className="size-5" aria-hidden />
          </button>
        </div>

        {error ? (
          <p className="p-6 text-sm text-red-700">{t("detail.error")}</p>
        ) : !order ? (
          <div className="grid h-48 place-items-center">
            <Loader2 className="size-6 animate-spin text-brand-600" aria-hidden />
          </div>
        ) : (
          <div className="space-y-6 p-5 sm:p-6">
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge status={order.status} />
              <span className="inline-flex items-center gap-1 rounded-full bg-ink-100 px-2.5 py-1 text-xs font-semibold text-ink-700">
                {order.channel === "pos" ? <Store className="size-3.5" aria-hidden /> : <Ticket className="size-3.5" aria-hidden />}
                {t(`channel.${order.channel}`)}
                {order.sold_by ? ` · ${order.sold_by}` : ""}
              </span>
              <span className="text-xs text-ink-500">
                {t("detail.placed", { date: `${dateTime(order.created_at, locale).date} ${dateTime(order.created_at, locale).time}` })}
              </span>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <Block title={t("detail.buyer")}>
                <p className="font-semibold text-ink-900">{order.buyer.name}</p>
                {order.buyer.email && <p className="break-all text-ink-600">{order.buyer.email}</p>}
                {order.buyer.phone && <p className="text-ink-600">{order.buyer.phone}</p>}
              </Block>
              <Block title={t("detail.money")}>
                <Money label={t("detail.subtotal")} value={formatFcfa(order.subtotal, locale)} />
                {order.service_fee > 0 && <Money label={t("detail.fee")} value={formatFcfa(order.service_fee, locale)} />}
                <Money label={t("detail.commission", { rate: order.commission_rate.toLocaleString(locale) })} value={`−${formatFcfa(order.commission, locale)}`} />
                <Money label={t("detail.net")} value={formatFcfa(order.net, locale)} strong />
              </Block>
            </div>

            <Block title={t("detail.lines")}>
              <ul className="divide-y divide-ink-100">
                {order.items.map((i) => (
                  <li key={i.name} className="flex items-center justify-between gap-3 py-2">
                    <span className="text-ink-800">
                      {i.name} × {i.quantity}
                      <span className="ml-1 text-xs text-ink-500">({formatFcfa(i.unit_price, locale)})</span>
                    </span>
                    <span className="font-semibold tabular-nums">{formatFcfa(i.line_total, locale)}</span>
                  </li>
                ))}
              </ul>
            </Block>

            {order.tickets.length > 0 && (
              <Block title={t("detail.ticketList", { count: order.tickets.length })}>
                <ul className="grid gap-2 sm:grid-cols-2">
                  {order.tickets.map((tk) => (
                    <li key={tk.code} className="flex items-center justify-between gap-2 rounded-xl bg-ink-50 px-3 py-2">
                      <span className="min-w-0">
                        <span className="block font-mono text-xs font-semibold text-ink-900">{tk.code}</span>
                        <span className="block truncate text-xs text-ink-500">
                          {tk.category}
                          {tk.seat_no ? ` · ${t("detail.seat")} ${tk.seat_no}` : ""}
                        </span>
                      </span>
                      <span className={cn("shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold", tk.status === "used" ? "bg-ink-200 text-ink-700" : tk.status === "valid" ? "bg-emerald-100 text-emerald-700" : "bg-red-100 text-red-700")}>
                        {t(`ticket.${tk.status}`)}
                      </span>
                    </li>
                  ))}
                </ul>
              </Block>
            )}

            {order.payments.length > 0 && (
              <Block title={t("detail.payments")}>
                <ul className="divide-y divide-ink-100">
                  {order.payments.map((p) => (
                    <li key={p.reference} className="flex flex-wrap items-center justify-between gap-2 py-2">
                      <span className="min-w-0">
                        <span className="block font-semibold text-ink-900">
                          {provider(p.provider)}
                          {p.phone ? <span className="ml-1.5 font-normal text-ink-500">{p.phone}</span> : null}
                        </span>
                        <span className="block text-xs text-ink-500">
                          {p.reference} · {dateTime(p.at, locale).date} {dateTime(p.at, locale).time}
                        </span>
                      </span>
                      <span className={cn("rounded-full px-2 py-0.5 text-[11px] font-semibold", p.status === "success" ? "bg-emerald-100 text-emerald-700" : p.status === "pending" ? "bg-amber-100 text-amber-700" : "bg-ink-100 text-ink-600")}>
                        {tp(p.status)}
                      </span>
                    </li>
                  ))}
                </ul>
              </Block>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

function Block({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-2xl p-4 text-sm ring-1 ring-ink-100">
      <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-ink-500">{title}</h3>
      {children}
    </section>
  );
}

function Money({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <p className={cn("flex items-center justify-between gap-3 py-0.5", strong && "mt-1 border-t border-ink-100 pt-2 font-bold text-ink-900")}>
      <span className={strong ? "" : "text-ink-600"}>{label}</span>
      <span className="tabular-nums">{value}</span>
    </p>
  );
}
