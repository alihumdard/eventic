"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import { useLocale, useTranslations } from "next-intl";
import { Area, AreaChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import {
  ArrowDownRight,
  ArrowUpRight,
  CalendarDays,
  ChevronDown,
  ChevronRight,
  Download,
  FileSpreadsheet,
  FileText,
  Home,
  Loader2,
  Percent,
  ReceiptText,
  ShoppingBag,
  Ticket,
  TrendingUp,
  Trophy,
  Users,
  Wallet,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { API_URL, api, getToken } from "@/lib/api";
import { cn } from "@/lib/cn";
import { categoryStyle } from "@/lib/event-media";
import { formatFcfa } from "@/lib/format";
import { DashboardShell } from "../DashboardShell";
import { DATE, Select, Tips, dateTime, downloadCsv } from "../list-ui";

type Point = { date: string; revenue: number; net: number; orders: number; tickets: number };
type EventRow = {
  id: number;
  title: string;
  category: string;
  poster_url: string | null;
  starts_at: string | null;
  status: string;
  capacity: number;
  sold_total: number;
  orders: number;
  tickets: number;
  revenue: number;
  net: number;
  checked_in: number;
  attendance: number | null;
};
type Change = { orders: number | null; tickets: number | null; revenue: number | null; net: number | null };
type Report = {
  period: { from: string; to: string; days: number; granularity: "day" | "month" };
  stats: { orders: number; tickets: number; checked_in: number; revenue: number; commission: number; net: number; change: Change };
  series: Point[];
  categories: { name: string | null; tickets: number; revenue: number }[];
  channels: Record<"online" | "pos", { orders: number; tickets: number; revenue: number }>;
  payments: { provider: string; count: number; amount: number }[];
  events: EventRow[];
  insights: { average_order: number | null; attendance_rate: number | null; best_period: Point | null; top_event: EventRow | null };
  commission_rate: number;
  filters: { events: { id: number; title: string }[] };
};
type Metric = "revenue" | "tickets" | "orders";

const PRESETS = [7, 30, 90, 365] as const;
const PIE = ["var(--color-brand-600)", "var(--color-fuchsia-500)", "var(--color-amber-400)", "var(--color-sky-500)", "var(--color-ink-300)"];
const PROVIDERS: Record<string, string> = { wave: "Wave", airtel: "Airtel Money", nita: "NITA", amana: "AMANA" };

/** yyyy-mm-dd of today minus n days, in Niger time. */
function niameyDay(minusDays = 0) {
  const d = new Date(Date.now() - minusDays * 86400000);
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Niamey" }).format(d);
}

/** Screen 31: reports and analytics over a period, with CSV and PDF exports. */
export function OrganizerReports() {
  return (
    <DashboardShell role="organizer">
      <ReportsBody />
    </DashboardShell>
  );
}

function Card({ title, icon: Icon, action, children, className }: { title: string; icon?: LucideIcon; action?: React.ReactNode; children: React.ReactNode; className?: string }) {
  return (
    <section className={cn("min-w-0 rounded-2xl bg-white p-5 shadow-sm ring-1 ring-ink-100", className)}>
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 font-display text-base font-extrabold text-ink-900">
          {Icon && <Icon className="size-5 text-brand-600" aria-hidden />}
          {title}
        </h2>
        {action}
      </div>
      {children}
    </section>
  );
}

function Delta({ value }: { value: number | null | undefined }) {
  const t = useTranslations("dashboard.reports");
  const locale = useLocale();
  if (value === null || value === undefined) return <span className="text-xs text-ink-400">{t("noCompare")}</span>;
  const up = value >= 0;
  const Icon = up ? ArrowUpRight : ArrowDownRight;
  return (
    <span className={cn("inline-flex items-center gap-0.5 text-xs font-semibold tabular-nums", up ? "text-emerald-600" : "text-red-600")}>
      <Icon className="size-3.5" aria-hidden />
      {up ? "+" : ""}
      {value.toLocaleString(locale === "en" ? "en-US" : "fr-FR", { maximumFractionDigits: 1 })} %
    </span>
  );
}

const TONES = {
  brand: "bg-brand-50 text-brand-600",
  emerald: "bg-emerald-50 text-emerald-600",
  amber: "bg-amber-50 text-amber-600",
  red: "bg-red-50 text-red-600",
  sky: "bg-sky-50 text-sky-600",
};

function Kpi({ icon: Icon, tone, value, label, delta, note }: { icon: LucideIcon; tone: keyof typeof TONES; value: string; label: string; delta?: React.ReactNode; note?: string }) {
  return (
    <div className="flex items-start gap-3 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-ink-100">
      <span className={cn("grid size-11 shrink-0 place-items-center rounded-xl", TONES[tone])}>
        <Icon className="size-5" aria-hidden />
      </span>
      <div className="min-w-0">
        <p className="whitespace-nowrap font-display text-xl font-extrabold tabular-nums text-ink-900 xl:text-lg 2xl:text-xl">{value}</p>
        <p className="text-xs leading-tight text-ink-500">{label}</p>
        <div className="mt-1 leading-tight">{delta ?? (note && <span className="text-xs text-ink-400">{note}</span>)}</div>
      </div>
    </div>
  );
}

function Donut({ data, center, sub }: { data: { label: string; value: number }[]; center: string; sub: string }) {
  const locale = useLocale();
  const total = data.reduce((a, d) => a + d.value, 0);
  return (
    <div className="flex flex-col items-center gap-4 sm:flex-row xl:flex-col 2xl:flex-row">
      <div className="relative size-36 shrink-0">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie data={data} dataKey="value" innerRadius="66%" outerRadius="100%" startAngle={90} endAngle={-270} stroke="none" isAnimationActive={false}>
              {data.map((d, i) => (
                <Cell key={d.label} fill={PIE[i % PIE.length]} />
              ))}
            </Pie>
          </PieChart>
        </ResponsiveContainer>
        <div className="absolute inset-0 grid place-items-center text-center">
          <div>
            <p className="font-display text-xl font-extrabold tabular-nums text-ink-900">{center}</p>
            <p className="text-[11px] text-ink-500">{sub}</p>
          </div>
        </div>
      </div>
      <ul className="w-full space-y-2 text-sm">
        {data.map((d, i) => (
          <li key={d.label} className="flex items-center justify-between gap-3">
            <span className="flex min-w-0 items-center gap-2 text-ink-700">
              <span className="size-2.5 shrink-0 rounded-full" style={{ background: PIE[i % PIE.length] }} aria-hidden />
              <span className="truncate">{d.label}</span>
            </span>
            <b className="tabular-nums text-ink-900">{total ? ((d.value / total) * 100).toLocaleString(locale === "en" ? "en-US" : "fr-FR", { maximumFractionDigits: 1 }) : 0} %</b>
          </li>
        ))}
      </ul>
    </div>
  );
}

function ReportsBody() {
  const t = useTranslations("dashboard.reports");
  const td = useTranslations("dashboard");
  const locale = useLocale();
  const [from, setFrom] = useState(() => niameyDay(29));
  const [to, setTo] = useState(() => niameyDay(0));
  const [event, setEvent] = useState("");
  const [metric, setMetric] = useState<Metric>("revenue");
  const [data, setData] = useState<Report | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [exportOpen, setExportOpen] = useState(false);
  const [exporting, setExporting] = useState<"csv" | "pdf" | null>(null);
  const exportRef = useRef<HTMLDivElement>(null);

  const query = useCallback(() => {
    const p = new URLSearchParams({ from, to });
    if (event) p.set("event", event);
    return p;
  }, [from, to, event]);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setData(await api<Report>(`/organizer/reports?${query()}`, { locale }));
    } catch (err) {
      setError(err instanceof Error ? err.message : td("retry"));
    } finally {
      setLoading(false);
    }
  }, [query, locale, td]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (!exportOpen) return;
    const close = (e: MouseEvent) => !exportRef.current?.contains(e.target as Node) && setExportOpen(false);
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setExportOpen(false);
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", esc);
    };
  }, [exportOpen]);

  async function exportAs(format: "csv" | "pdf") {
    setExportOpen(false);
    setExporting(format);
    const p = query();
    p.set("format", format);
    const ok = await downloadCsv(`${API_URL}/organizer/reports/export?${p}`, getToken(), locale, `eventic-${t("fileName")}-${from}-${to}.${format}`);
    if (!ok) setError(t("exportError"));
    setExporting(null);
  }

  const preset = (days: number) => {
    setFrom(niameyDay(days - 1));
    setTo(niameyDay(0));
  };
  const activePreset = to === niameyDay(0) ? PRESETS.find((d) => from === niameyDay(d - 1)) : undefined;

  const tag = locale === "en" ? "en-GB" : "fr-FR";
  const nf = (n: number) => n.toLocaleString(locale === "en" ? "en-US" : "fr-FR");
  const fc = (n: number) => formatFcfa(n, locale);
  const compact = (n: number) => new Intl.NumberFormat(tag, { notation: "compact", maximumFractionDigits: 1 }).format(n);
  const label = (d: string, long = false) =>
    d.length === 7
      ? new Intl.DateTimeFormat(tag, { month: long ? "long" : "short", year: long ? "numeric" : undefined, timeZone: "UTC" }).format(new Date(d + "-01T00:00:00Z"))
      : new Intl.DateTimeFormat(tag, { day: "numeric", month: "short", year: long ? "numeric" : undefined, timeZone: "UTC" }).format(new Date(d + "T00:00:00Z"));
  const value = (n: number) => (metric === "revenue" ? fc(n) : nf(n));

  const s = data?.stats;
  const ch = s?.change;
  const cats = (data?.categories ?? []).map((c) => ({ label: c.name ?? t("others"), value: c.tickets }));
  const channels = data ? [{ label: t("channels.online"), value: data.channels.online.revenue }, { label: t("channels.pos"), value: data.channels.pos.revenue }] : [];
  const totalPay = (data?.payments ?? []).reduce((a, p) => a + p.amount, 0);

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
          {t("titleA")} <span className="text-fuchsia-300">{t("titleB")}</span>
        </h1>
        <p className="mt-1.5 max-w-xl text-sm text-white/85 sm:text-base">{t("sub")}</p>
      </section>

      {/* Filters */}
      <div className="flex flex-col gap-3 rounded-2xl bg-white p-3 shadow-sm ring-1 ring-ink-100 lg:flex-row lg:flex-wrap lg:items-center">
        <div className="flex gap-1 rounded-xl bg-ink-50 p-1" role="group" aria-label={t("period")}>
          {PRESETS.map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => preset(d)}
              aria-pressed={activePreset === d}
              className={cn(
                "h-8 flex-1 rounded-lg px-3 text-xs font-semibold whitespace-nowrap transition-colors",
                activePreset === d ? "bg-brand-600 text-white shadow-sm" : "text-ink-600 hover:bg-white hover:text-brand-700",
              )}
            >
              {t(`presets.${d}`)}
            </button>
          ))}
        </div>
        <div className="grid grid-cols-2 items-center gap-2 sm:flex">
          <label className="min-w-0">
            <span className="sr-only">{t("from")}</span>
            <input type="date" value={from} max={to} onChange={(e) => e.target.value && setFrom(e.target.value)} className={cn(DATE, "w-full")} />
          </label>
          <label className="min-w-0">
            <span className="sr-only">{t("to")}</span>
            <input type="date" value={to} min={from} max={niameyDay(0)} onChange={(e) => e.target.value && setTo(e.target.value)} className={cn(DATE, "w-full")} />
          </label>
        </div>
        <div className="min-w-0 lg:w-64">
          <Select label={t("event")} value={event} onChange={setEvent}>
            <option value="">{t("allEvents")}</option>
            {data?.filters.events.map((e) => (
              <option key={e.id} value={e.id}>
                {e.title}
              </option>
            ))}
          </Select>
        </div>
        <div className="relative lg:ml-auto" ref={exportRef}>
          <button
            type="button"
            onClick={() => setExportOpen((o) => !o)}
            aria-expanded={exportOpen}
            aria-haspopup="menu"
            disabled={!!exporting}
            className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl px-4 text-sm font-semibold text-brand-700 ring-1 ring-brand-300 transition-colors hover:bg-brand-50 disabled:opacity-60 lg:w-auto"
          >
            {exporting ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <Download className="size-4" aria-hidden />}
            {t("export")}
            <ChevronDown className="size-4" aria-hidden />
          </button>
          {exportOpen && (
            <div role="menu" className="absolute right-0 z-20 mt-2 w-full min-w-52 overflow-hidden rounded-xl bg-white py-1 shadow-lg ring-1 ring-ink-100 lg:w-auto">
              <button type="button" role="menuitem" onClick={() => exportAs("pdf")} className="flex w-full items-center gap-2.5 px-4 py-2.5 text-left text-sm text-ink-800 hover:bg-brand-50">
                <FileText className="size-4 text-red-500" aria-hidden />
                {t("exportPdf")}
              </button>
              <button type="button" role="menuitem" onClick={() => exportAs("csv")} className="flex w-full items-center gap-2.5 px-4 py-2.5 text-left text-sm text-ink-800 hover:bg-brand-50">
                <FileSpreadsheet className="size-4 text-emerald-600" aria-hidden />
                {t("exportCsv")}
              </button>
            </div>
          )}
        </div>
      </div>

      {error && (
        <div role="alert" className="flex items-center justify-between gap-3 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700 ring-1 ring-red-200">
          {error}
          <button type="button" onClick={load} className="font-semibold underline">
            {td("retry")}
          </button>
        </div>
      )}

      <div className={cn("space-y-6 transition-opacity", loading && data && "opacity-60")} aria-busy={loading}>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3 xl:grid-cols-5">
          <Kpi icon={ShoppingBag} tone="brand" value={s ? nf(s.orders) : "—"} label={t("stats.orders")} delta={s && <Delta value={ch?.orders} />} />
          <Kpi icon={Users} tone="sky" value={s ? nf(s.tickets) : "—"} label={t("stats.tickets")} delta={s && <Delta value={ch?.tickets} />} />
          <Kpi icon={ReceiptText} tone="emerald" value={s ? fc(s.revenue) : "—"} label={t("stats.revenue")} delta={s && <Delta value={ch?.revenue} />} />
          <Kpi icon={Percent} tone="red" value={s ? fc(s.commission) : "—"} label={t("stats.commission", { rate: data?.commission_rate ?? 3 })} note={t("stats.commissionNote")} />
          <Kpi icon={Wallet} tone="amber" value={s ? fc(s.net) : "—"} label={t("stats.net")} delta={s && <Delta value={ch?.net} />} />
        </div>
        {data && <p className="-mt-3 text-xs text-ink-500">{t("compareNote", { days: data.period.days })}</p>}

        <div className="grid gap-6 xl:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)_minmax(0,1fr)]">
          <Card
            title={t("trend.title")}
            icon={TrendingUp}
            action={
              <select value={metric} onChange={(e) => setMetric(e.target.value as Metric)} aria-label={t("trend.metric")} className="h-9 rounded-lg border border-ink-200 bg-white px-2.5 text-xs font-semibold text-ink-700 outline-none focus:border-brand-500">
                {(["revenue", "tickets", "orders"] as const).map((m) => (
                  <option key={m} value={m}>
                    {t(`trend.${m}`)}
                  </option>
                ))}
              </select>
            }
          >
            <div className="h-60" role="img" aria-label={t("trend.title")}>
              {data && (
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={data.series} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
                    <defs>
                      <linearGradient id="reportFill" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="var(--color-brand-500)" stopOpacity={0.28} />
                        <stop offset="100%" stopColor="var(--color-brand-500)" stopOpacity={0.02} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid vertical={false} stroke="var(--color-ink-100)" />
                    <XAxis dataKey="date" tickFormatter={(d: string) => label(d)} tick={{ fontSize: 12, fill: "var(--color-ink-500)" }} tickLine={false} axisLine={{ stroke: "var(--color-ink-200)" }} minTickGap={24} />
                    <YAxis tickFormatter={compact} tick={{ fontSize: 12, fill: "var(--color-ink-500)" }} tickLine={false} axisLine={false} width={44} allowDecimals={false} />
                    <Tooltip
                      cursor={{ stroke: "var(--color-brand-300)", strokeWidth: 1, strokeDasharray: "4 4" }}
                      content={({ active, payload }) => {
                        if (!active || !payload?.length) return null;
                        const p = payload[0]!.payload as Point;
                        return (
                          <div className="rounded-xl bg-white px-3 py-2 text-xs shadow-lg ring-1 ring-ink-100">
                            <p className="font-semibold text-ink-900">{label(p.date, true)}</p>
                            <p className="tabular-nums text-brand-700">
                              {t(`trend.${metric}`)} : <b>{value(p[metric])}</b>
                            </p>
                          </div>
                        );
                      }}
                    />
                    <Area type="monotone" dataKey={metric} stroke="var(--color-brand-600)" strokeWidth={2} fill="url(#reportFill)" dot={data.series.length <= 31 ? { r: 3, fill: "var(--color-brand-600)", strokeWidth: 0 } : false} activeDot={{ r: 4 }} />
                  </AreaChart>
                </ResponsiveContainer>
              )}
            </div>
          </Card>

          <Card title={t("types.title")} icon={Ticket}>
            {cats.length ? <Donut data={cats} center={nf(s!.tickets)} sub={t("types.tickets")} /> : <Empty loading={!data} />}
          </Card>

          <Card title={t("insights.title")} icon={Trophy}>
            {data ? (
              <ul className="space-y-2.5">
                <Insight icon={ReceiptText} value={data.insights.average_order !== null ? fc(data.insights.average_order) : "—"} label={t("insights.average")} />
                <Insight
                  icon={Users}
                  value={data.insights.attendance_rate !== null ? `${data.insights.attendance_rate.toLocaleString(locale === "en" ? "en-US" : "fr-FR")} %` : "—"}
                  label={data.insights.attendance_rate !== null ? t("insights.attendance") : t("insights.attendanceLater")}
                />
                <Insight
                  icon={CalendarDays}
                  value={data.insights.best_period ? fc(data.insights.best_period.revenue) : "—"}
                  label={data.insights.best_period ? t(data.period.granularity === "month" ? "insights.bestMonth" : "insights.bestDay", { date: label(data.insights.best_period.date, true) }) : t("insights.noSales")}
                />
                <Insight icon={Trophy} value={data.insights.top_event?.title ?? "—"} label={t("insights.topEvent")} />
              </ul>
            ) : (
              <Empty loading />
            )}
          </Card>
        </div>

        <div className="grid gap-6 xl:grid-cols-[minmax(0,2.2fr)_minmax(0,1fr)]">
          <Card title={t("events.title")} icon={CalendarDays} action={<Link href="/organizer/events" className="text-xs font-semibold text-brand-700 hover:underline">{t("events.all")}</Link>}>
            <div className="-mx-5 overflow-x-auto">
              <table className="w-full min-w-[720px] text-sm">
                <thead className="bg-ink-50/70 text-left text-xs font-semibold uppercase tracking-wide text-ink-500">
                  <tr>
                    <th className="px-5 py-3">{t("events.event")}</th>
                    <th className="px-3 py-3">{t("events.date")}</th>
                    <th className="px-3 py-3">{t("events.sold")}</th>
                    <th className="px-3 py-3 text-right">{t("events.revenue")}</th>
                    <th className="px-3 py-3 text-right">{t("events.net")}</th>
                    <th className="px-5 py-3 text-right">{t("events.attendance")}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-ink-100">
                  {data?.events.slice(0, 8).map((e) => {
                    const cat = categoryStyle(e.category);
                    return (
                      <tr key={e.id}>
                        <td className="px-5 py-3">
                          <div className="flex min-w-0 items-center gap-3">
                            <span className={cn("relative h-9 w-14 shrink-0 overflow-hidden rounded-md bg-gradient-to-br", cat.bg)}>
                              {e.poster_url ? (
                                <Image src={e.poster_url} alt="" fill sizes="56px" className="object-cover" unoptimized />
                              ) : cat.image ? (
                                <Image src={cat.image} alt="" fill sizes="56px" className="object-cover opacity-70" />
                              ) : null}
                            </span>
                            <p className="line-clamp-2 max-w-[15rem] font-semibold leading-snug text-ink-900">{e.title}</p>
                          </div>
                        </td>
                        <td className="whitespace-nowrap px-3 py-3 text-ink-600">{e.starts_at ? dateTime(e.starts_at, locale).date : "—"}</td>
                        <td className="whitespace-nowrap px-3 py-3 tabular-nums text-ink-700">
                          {nf(e.tickets)} <span className="text-ink-400">/ {nf(e.capacity)}</span>
                        </td>
                        <td className="whitespace-nowrap px-3 py-3 text-right tabular-nums text-ink-700">{fc(e.revenue)}</td>
                        <td className="whitespace-nowrap px-3 py-3 text-right font-semibold tabular-nums text-ink-900">{fc(e.net)}</td>
                        <td className="px-5 py-3 text-right tabular-nums text-ink-700">{e.attendance === null ? <span className="text-ink-400">—</span> : `${e.attendance} %`}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              {data && data.events.length === 0 && <p className="py-8 text-center text-sm text-ink-500">{t("empty")}</p>}
            </div>
            {data && data.events.length > 8 && <p className="mt-3 text-xs text-ink-500">{t("events.more", { count: data.events.length - 8 })}</p>}
            <p className="mt-2 text-xs text-ink-500">{t("events.note")}</p>
          </Card>

          <div className="space-y-6">
            <Card title={t("channels.title")}>
              {data && s!.revenue > 0 ? <Donut data={channels} center={nf(s!.orders)} sub={t("channels.orders")} /> : <Empty loading={!data} />}
            </Card>
            <Card title={t("payments.title")}>
              {data && data.payments.length ? (
                <ul className="space-y-3 text-sm">
                  {data.payments.map((p) => (
                    <li key={p.provider}>
                      <div className="flex justify-between gap-2">
                        <span className="font-semibold text-ink-800">{PROVIDERS[p.provider] ?? t(`payments.${p.provider === "cash" ? "cash" : "other"}`)}</span>
                        <span className="tabular-nums text-ink-700">{fc(p.amount)}</span>
                      </div>
                      <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-ink-100">
                        <span className="block h-full rounded-full bg-brand-500" style={{ width: `${totalPay ? (p.amount / totalPay) * 100 : 0}%` }} />
                      </div>
                      <p className="mt-1 text-xs text-ink-500">{t("payments.count", { count: p.count })}</p>
                    </li>
                  ))}
                </ul>
              ) : (
                <Empty loading={!data} />
              )}
            </Card>
          </div>
        </div>
      </div>

      <Tips title={t("tips.title")} tips={[t("tips.a"), t("tips.b"), t("tips.c")]} />
    </div>
  );
}

function Insight({ icon: Icon, value, label }: { icon: LucideIcon; value: string; label: string }) {
  return (
    <li className="flex items-center gap-3 rounded-xl p-3 ring-1 ring-ink-100">
      <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-brand-50 text-brand-600">
        <Icon className="size-4" aria-hidden />
      </span>
      <div className="min-w-0">
        <p className="truncate font-display text-sm font-extrabold text-ink-900">{value}</p>
        <p className="text-xs leading-tight text-ink-500">{label}</p>
      </div>
    </li>
  );
}

function Empty({ loading }: { loading?: boolean }) {
  const t = useTranslations("dashboard.reports");
  return <div className="grid h-36 place-items-center text-center text-sm text-ink-500">{loading ? <Loader2 className="size-5 animate-spin text-brand-500" aria-hidden /> : t("empty")}</div>;
}
