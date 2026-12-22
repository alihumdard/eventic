"use client";

import { useCallback, useEffect, useState } from "react";
import Image from "next/image";
import { useLocale, useTranslations } from "next-intl";
import {
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  CalendarDays,
  CalendarPlus,
  Clock3,
  Coins,
  Loader2,
  MapPin,
  PlusCircle,
  Ticket,
  TrendingUp,
  Wallet,
  Zap,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { api, ApiError } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { cn } from "@/lib/cn";
import { formatEventDate, formatFcfa } from "@/lib/format";
import { DashboardShell, initials } from "./DashboardShell";
import { SalesChart, type SalesPoint } from "./SalesChart";

type EventStatus = "live" | "upcoming" | "draft" | "ended" | "cancelled";

type DashboardData = {
  organizer: { name: string; status: string; commission_rate: number };
  stats: { events: number; tickets_sold: number; gross_revenue: number; net_earnings: number; balance: number };
  sales: { days: number; total: number; change: number | null; series: SalesPoint[] };
  recent_events: {
    id: number;
    slug: string;
    title: string;
    starts_at: string | null;
    venue: string;
    city: string;
    category: string;
    status: EventStatus;
    poster_url: string | null;
  }[];
  recent_orders: {
    reference: string;
    buyer: string;
    event: string | null;
    tickets: number;
    total: number;
    channel: string;
    paid_at: string | null;
  }[];
};

const PERIODS = [7, 30, 90] as const;
const CATEGORY_IMAGES = ["concert", "conference", "sport", "theatre"];

const STATUS_STYLE: Record<EventStatus, string> = {
  live: "bg-emerald-50 text-emerald-700 ring-emerald-100",
  upcoming: "bg-brand-50 text-brand-700 ring-brand-100",
  draft: "bg-ink-100 text-ink-600 ring-ink-200",
  ended: "bg-ink-50 text-ink-500 ring-ink-100",
  cancelled: "bg-red-50 text-red-700 ring-red-100",
};

function Panel({
  title,
  icon: Icon,
  action,
  children,
  className,
}: {
  title: string;
  icon: LucideIcon;
  action?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section className={cn("min-w-0 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-ink-100 sm:p-5", className)}>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
        <h2 className="flex items-center gap-2.5 font-display text-lg font-extrabold text-ink-900">
          <Icon className="size-5 text-brand-600" aria-hidden />
          {title}
        </h2>
        {action}
      </div>
      {children}
    </section>
  );
}

function MoreLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link href={href} className="group inline-flex shrink-0 items-center gap-1 text-sm font-semibold text-brand-700 hover:text-brand-800">
      {children}
      <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" aria-hidden />
    </Link>
  );
}

function Empty({ icon: Icon, text, hint }: { icon: LucideIcon; text: string; hint?: string }) {
  return (
    <div className="flex flex-col items-center rounded-xl border border-dashed border-ink-200 px-4 py-8 text-center">
      <span className="grid size-11 place-items-center rounded-full bg-brand-50 text-brand-600">
        <Icon className="size-5" aria-hidden />
      </span>
      <p className="mt-3 text-sm font-semibold text-ink-800">{text}</p>
      {hint && <p className="mt-1 max-w-xs text-xs text-ink-500">{hint}</p>}
    </div>
  );
}

function Content({ onLoaded }: { onLoaded: (status: string) => void }) {
  const t = useTranslations("dashboard.organizer");
  const td = useTranslations("dashboard");
  const te = useTranslations("errors");
  const locale = useLocale();
  const { user } = useAuth();
  const [days, setDays] = useState<(typeof PERIODS)[number]>(30);
  const [data, setData] = useState<DashboardData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api<DashboardData>(`/organizer/dashboard?days=${days}`, { locale });
      setData(res);
      onLoaded(res.organizer.status);
    } catch (err) {
      setError(err instanceof ApiError ? err.message || te("generic") : te("network"));
    } finally {
      setLoading(false);
    }
  }, [days, locale, onLoaded, te]);

  useEffect(() => {
    load();
  }, [load]);

  if (!data) {
    return (
      <div className="grid min-h-[50vh] place-items-center rounded-2xl bg-white ring-1 ring-ink-100" role="status">
        {error ? (
          <div className="text-center">
            <p className="text-sm text-red-700">{error}</p>
            <button type="button" onClick={load} className="mt-3 text-sm font-semibold text-brand-700 hover:underline">
              {td("retry")}
            </button>
          </div>
        ) : (
          <span className="flex items-center gap-2 text-sm text-ink-500">
            <Loader2 className="size-5 animate-spin text-brand-600" aria-hidden />
            {td("loading")}
          </span>
        )}
      </div>
    );
  }

  const { stats, sales } = data;
  const firstName = user?.name.split(" ")[0] ?? "";

  const num = (n: number) => new Intl.NumberFormat(locale === "en" ? "en-GB" : "fr-FR").format(n);
  const tiles: { icon: LucideIcon; value: string; unit?: string; label: string; hint?: string; featured?: boolean }[] = [
    { icon: CalendarDays, value: String(stats.events), label: t("stats.events"), featured: true },
    { icon: Ticket, value: num(stats.tickets_sold), label: t("stats.tickets") },
    { icon: Coins, value: num(stats.gross_revenue), unit: "FCFA", label: t("stats.gross") },
    {
      icon: Wallet,
      value: num(stats.net_earnings),
      unit: "FCFA",
      label: t("stats.net"),
      hint: t("stats.netHint", { rate: data.organizer.commission_rate }),
    },
  ];

  const quick = [
    { href: "/organizer/events/new", icon: PlusCircle, label: t("actions.create"), primary: true },
    { href: "/organizer/events", icon: CalendarDays, label: t("actions.manage") },
    { href: "/organizer/orders", icon: Ticket, label: t("actions.orders") },
    { href: "/organizer/reports", icon: BarChart3, label: t("actions.reports") },
  ];

  return (
    <div className="space-y-5 lg:space-y-6">
      {/* Hero banner */}
      <section className="relative isolate overflow-hidden rounded-2xl bg-brand-950 px-5 py-6 text-white sm:px-8 sm:py-8">
        <Image src="/images/event-hero-concert.jpg" alt="" fill priority sizes="(min-width: 1024px) 75vw, 100vw" className="-z-10 object-cover object-[70%_center]" />
        <div className="absolute inset-0 -z-10 bg-gradient-to-r from-brand-950 from-30% via-brand-950/75 to-brand-950/20" aria-hidden />
        <h1 className="font-display text-[26px] font-extrabold leading-tight sm:text-4xl">
          {t("titleA")} <span className="bg-gradient-to-r from-fuchsia-400 to-brand-300 bg-clip-text text-transparent">{t("titleB")}</span>
        </h1>
        <p className="mt-2 max-w-xl text-sm text-white/85 sm:text-base">{t("hello", { name: firstName, org: data.organizer.name })}</p>
      </section>

      {data.organizer.status !== "verified" && (
        <p className="flex items-start gap-3 rounded-2xl bg-amber-50 px-4 py-3 text-sm text-amber-800 ring-1 ring-amber-100">
          <Clock3 className="mt-0.5 size-5 shrink-0" aria-hidden />
          {t("pendingNote")}
        </p>
      )}

      {/* Stat tiles */}
      <ul className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        {tiles.map(({ icon: Icon, value, unit, label, hint, featured }) => (
          <li
            key={label}
            className={cn(
              "flex flex-col gap-3 rounded-2xl p-4 sm:flex-row sm:items-center sm:gap-4 sm:p-5",
              featured
                ? "bg-gradient-to-br from-brand-600 to-purple-600 text-white shadow-[0_12px_28px_rgb(91_33_182/0.25)]"
                : "bg-white shadow-sm ring-1 ring-ink-100",
            )}
          >
            <span
              className={cn(
                "grid size-11 shrink-0 place-items-center rounded-xl sm:size-12",
                featured ? "bg-white/15 text-white" : "bg-brand-50 text-brand-600",
              )}
            >
              <Icon className="size-6" aria-hidden />
            </span>
            <span className="min-w-0">
              <span className={cn("block font-display text-xl font-extrabold leading-tight tabular-nums sm:text-2xl", !featured && "text-ink-900")}>
                {value}
                {unit && <span className="ml-1 text-xs font-bold text-ink-500 sm:text-sm">{unit}</span>}
              </span>
              <span className={cn("block text-sm", featured ? "text-white/85" : "text-ink-600")}>{label}</span>
              {hint && <span className="block text-xs text-ink-400">{hint}</span>}
            </span>
          </li>
        ))}
      </ul>

      <div className="grid grid-cols-1 gap-5 lg:gap-6 xl:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)]">
        <Panel title={t("recentEvents")} icon={CalendarDays} action={<MoreLink href="/organizer/events">{t("viewAllEvents")}</MoreLink>}>
          {data.recent_events.length === 0 ? (
            <Empty icon={CalendarPlus} text={t("noEvents")} />
          ) : (
            <ul className="divide-y divide-ink-100">
              {data.recent_events.map((e) => {
                const img = e.poster_url ?? `/images/categories/${CATEGORY_IMAGES.includes(e.category) ? e.category : "concert"}.jpg`;
                return (
                  <li key={e.id} className="flex items-center gap-3 py-3 first:pt-0 last:pb-0 sm:gap-4">
                    <span className="relative h-12 w-16 shrink-0 overflow-hidden rounded-lg bg-brand-100 sm:h-16 sm:w-24">
                      <Image src={img} alt="" fill sizes="96px" className="object-cover" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <Link href={`/events/${e.slug}`} className="line-clamp-2 font-semibold leading-snug text-ink-900 hover:text-brand-700 sm:line-clamp-1">
                        {e.title}
                      </Link>
                      <span className="mt-1 flex flex-wrap gap-x-4 gap-y-0.5 text-xs text-ink-500">
                        {e.starts_at && (
                          <span className="flex items-center gap-1">
                            <CalendarDays className="size-3.5 text-brand-500" aria-hidden />
                            {formatEventDate(e.starts_at, locale, false)}
                          </span>
                        )}
                        <span className="flex min-w-0 items-center gap-1">
                          <MapPin className="size-3.5 shrink-0 text-brand-500" aria-hidden />
                          <span className="truncate">{e.venue}</span>
                        </span>
                      </span>
                    </span>
                    <span className={cn("shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold ring-1", STATUS_STYLE[e.status])}>
                      {t(`status.${e.status}`)}
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </Panel>

        <Panel title={t("quick")} icon={Zap}>
          <ul className="grid grid-cols-2 gap-3">
            {quick.map(({ href, icon: Icon, label, primary }) => (
              <li key={href}>
                <Link
                  href={href}
                  className={cn(
                    "flex h-full min-h-24 flex-col items-center justify-center gap-2 rounded-xl px-2 py-4 text-center text-sm font-semibold transition duration-200 hover:-translate-y-0.5",
                    primary
                      ? "bg-gradient-to-br from-brand-600 to-purple-600 text-white shadow-[0_10px_24px_rgb(91_33_182/0.25)] hover:shadow-[0_14px_30px_rgb(91_33_182/0.32)]"
                      : "bg-brand-50/70 text-ink-800 ring-1 ring-brand-100 hover:bg-brand-50 hover:text-brand-700",
                  )}
                >
                  <Icon className={cn("size-6", !primary && "text-brand-600")} aria-hidden />
                  {label}
                </Link>
              </li>
            ))}
          </ul>
        </Panel>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:gap-6 xl:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
        <Panel
          title={t("sales")}
          icon={TrendingUp}
          action={
            <label className="flex items-center gap-2 text-xs text-ink-500">
              <span className="sr-only">{t("period")}</span>
              <select
                value={days}
                onChange={(e) => setDays(Number(e.target.value) as (typeof PERIODS)[number])}
                className="h-9 rounded-lg border border-ink-200 bg-white px-2.5 text-sm font-medium text-ink-800 outline-none focus:border-brand-500 focus:ring-4 focus:ring-brand-100"
              >
                {PERIODS.map((d) => (
                  <option key={d} value={d}>
                    {t("days", { days: d })}
                  </option>
                ))}
              </select>
            </label>
          }
        >
          <div className={cn("transition-opacity", loading && "opacity-50")}>
            <div className="flex flex-wrap items-end gap-x-3 gap-y-1">
              <p className="font-display text-2xl font-extrabold tabular-nums text-ink-900 sm:text-3xl">{formatFcfa(sales.total, locale)}</p>
              {sales.change !== null && (
                <span
                  className={cn(
                    "mb-1 inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 text-xs font-semibold",
                    sales.change >= 0 ? "bg-emerald-50 text-emerald-700" : "bg-red-50 text-red-700",
                  )}
                >
                  {sales.change >= 0 ? <ArrowUpRight className="size-3.5" aria-hidden /> : <ArrowDownRight className="size-3.5" aria-hidden />}
                  {sales.change > 0 ? "+" : ""}
                  {sales.change} % <span className="sr-only">{t("vsPrevious")}</span>
                </span>
              )}
            </div>
            <p className="text-sm text-ink-500">{t("salesTotal")}</p>
            <div className="mt-4">
              {sales.total === 0 ? <Empty icon={TrendingUp} text={t("noSales")} hint={t("noSalesHint")} /> : <SalesChart series={sales.series} />}
            </div>
          </div>
        </Panel>

        <Panel title={t("orders")} icon={Ticket} action={<MoreLink href="/organizer/orders">{t("viewAllOrders")}</MoreLink>}>
          {data.recent_orders.length === 0 ? (
            <Empty icon={Ticket} text={t("noOrders")} hint={t("noSalesHint")} />
          ) : (
            <ul className="divide-y divide-ink-100">
              {data.recent_orders.map((o) => (
                <li key={o.reference} className="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
                  <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand-50 text-sm font-bold text-brand-700">{initials(o.buyer)}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold text-ink-900">{o.buyer}</span>
                    <span className="block truncate text-xs text-ink-500">
                      {o.event} · {t("ticketsCount", { count: o.tickets })} · {t(`channel.${o.channel === "pos" ? "pos" : "online"}`)}
                    </span>
                  </span>
                  <span className="shrink-0 text-right">
                    <span className="block text-sm font-semibold tabular-nums text-ink-900">{formatFcfa(o.total, locale)}</span>
                    {o.paid_at && (
                      <span className="block text-xs text-ink-400">
                        {new Intl.DateTimeFormat(locale === "en" ? "en-GB" : "fr-FR", {
                          day: "numeric",
                          month: "short",
                          hour: "2-digit",
                          minute: "2-digit",
                          timeZone: "Africa/Niamey",
                        }).format(new Date(o.paid_at))}
                      </span>
                    )}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>
    </div>
  );
}

/** Screen 21: organizer dashboard (real figures from GET /organizer/dashboard). */
export function OrganizerDashboard() {
  const [status, setStatus] = useState<string | null>(null);
  return (
    <DashboardShell role="organizer" orgStatus={status}>
      <Content onLoaded={setStatus} />
    </DashboardShell>
  );
}
