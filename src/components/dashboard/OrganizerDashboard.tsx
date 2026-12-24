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
  Users,
  ChevronRight,
  Home,
  LayoutDashboard,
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
  stats: {
    events: number;
    tickets_sold: number;
    gross_revenue: number;
    net_earnings: number;
    balance: number;
  };
  sales: {
    days: number;
    total: number;
    change: number | null;
    series: SalesPoint[];
  };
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
    <section
      className={cn(
        "min-w-0 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-ink-100 sm:p-5",
        className,
      )}
    >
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

function MoreLink({
  href,
  children,
}: {
  href: string;
  children: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      className="group inline-flex shrink-0 items-center gap-1 text-sm font-semibold text-brand-700 hover:text-brand-800"
    >
      {children}
      <ArrowRight
        className="size-4 transition-transform group-hover:translate-x-0.5"
        aria-hidden
      />
    </Link>
  );
}

function Empty({
  icon: Icon,
  text,
  hint,
}: {
  icon: LucideIcon;
  text: string;
  hint?: string;
}) {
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
      const res = await api<DashboardData>(
        `/organizer/dashboard?days=${days}`,
        { locale },
      );
      setData(res);
      onLoaded(res.organizer.status);
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message || te("generic") : te("network"),
      );
    } finally {
      setLoading(false);
    }
  }, [days, locale, onLoaded, te]);

  useEffect(() => {
    load();
  }, [load]);

  if (!data) {
    return (
      <div
        className="grid min-h-[50vh] place-items-center rounded-2xl bg-white ring-1 ring-ink-100"
        role="status"
      >
        {error ? (
          <div className="text-center">
            <p className="text-sm text-red-700">{error}</p>
            <button
              type="button"
              onClick={load}
              className="mt-3 text-sm font-semibold text-brand-700 hover:underline"
            >
              {td("retry")}
            </button>
          </div>
        ) : (
          <span className="flex items-center gap-2 text-sm text-ink-500">
            <Loader2
              className="size-5 animate-spin text-brand-600"
              aria-hidden
            />
            {td("loading")}
          </span>
        )}
      </div>
    );
  }

  const { stats, sales } = data;
  const firstName = user?.name.split(" ")[0] ?? "";

  const num = (n: number) =>
    new Intl.NumberFormat(locale === "en" ? "en-GB" : "fr-FR").format(n);

  // Colour per card / quick link: top strip, icon tile and hover tint.
  const TONES = {
    brand: {
      strip: "from-brand-500 to-purple-500",
      tile: "bg-brand-50 text-brand-600",
      glow: "from-brand-50/80",
    },
    fuchsia: {
      strip: "from-fuchsia-500 to-pink-500",
      tile: "bg-fuchsia-50 text-fuchsia-600",
      glow: "from-fuchsia-50/80",
    },
    amber: {
      strip: "from-amber-400 to-orange-500",
      tile: "bg-amber-50 text-amber-600",
      glow: "from-amber-50/80",
    },
    emerald: {
      strip: "from-emerald-400 to-teal-500",
      tile: "bg-emerald-50 text-emerald-600",
      glow: "from-emerald-50/80",
    },
    sky: {
      strip: "from-sky-400 to-blue-500",
      tile: "bg-sky-50 text-sky-600",
      glow: "from-sky-50/80",
    },
    rose: {
      strip: "from-rose-400 to-red-500",
      tile: "bg-rose-50 text-rose-600",
      glow: "from-rose-50/80",
    },
  } as const;
  type Tone = keyof typeof TONES;

  const cards: {
    href: string;
    icon: LucideIcon;
    value: string;
    unit?: string;
    label: string;
    hint: string;
    tone: Tone;
  }[] = [
    {
      href: "/organizer/events",
      icon: CalendarDays,
      value: num(stats.events),
      label: t("stats.events"),
      hint: t("stats.eventsHint"),
      tone: "brand",
    },
    {
      href: "/organizer/orders",
      icon: Ticket,
      value: num(stats.tickets_sold),
      label: t("stats.tickets"),
      hint: t("stats.ticketsHint"),
      tone: "fuchsia",
    },
    {
      href: "/organizer/reports",
      icon: Coins,
      value: num(stats.gross_revenue),
      unit: "FCFA",
      label: t("stats.gross"),
      hint: t("stats.grossHint"),
      tone: "amber",
    },
    {
      href: "/organizer/payouts",
      icon: Wallet,
      value: num(stats.net_earnings),
      unit: "FCFA",
      label: t("stats.net"),
      hint: t("stats.netHint", { rate: data.organizer.commission_rate }),
      tone: "emerald",
    },
  ];

  const quick: { href: string; icon: LucideIcon; label: string; tone: Tone }[] =
    [
      {
        href: "/organizer/events/new",
        icon: PlusCircle,
        label: t("actions.create"),
        tone: "brand",
      },
      {
        href: "/organizer/events",
        icon: CalendarDays,
        label: t("actions.manage"),
        tone: "sky",
      },
      {
        href: "/organizer/orders",
        icon: Ticket,
        label: t("actions.orders"),
        tone: "fuchsia",
      },
      {
        href: "/organizer/attendees",
        icon: Users,
        label: t("actions.attendees"),
        tone: "emerald",
      },
      {
        href: "/organizer/payouts",
        icon: Wallet,
        label: t("actions.payouts"),
        tone: "amber",
      },
      {
        href: "/organizer/reports",
        icon: BarChart3,
        label: t("actions.reports"),
        tone: "rose",
      },
    ];

  const chips = [
    { value: num(stats.events), label: t("stats.events") },
    { value: num(stats.tickets_sold), label: t("stats.tickets") },
    { value: formatFcfa(stats.balance, locale), label: t("stats.balance") },
  ];

  return (
    <div className="space-y-7 lg:space-y-8">
      {/* Page header: breadcrumb, icon and title */}
      <header className="border-b border-ink-200/70 pb-5">
        <nav
          aria-label="Breadcrumb"
          className="flex items-center gap-1.5 text-xs text-ink-500"
        >
          <Home className="size-3.5" aria-hidden />
          <span>{t("crumb")}</span>
          <ChevronRight className="size-3.5 text-ink-300" aria-hidden />
          <span className="font-semibold text-ink-800">
            {td("nav.dashboard")}
          </span>
        </nav>
        <div className="mt-3 flex items-center gap-4">
          <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-brand-100 text-brand-700">
            <LayoutDashboard className="size-6" aria-hidden />
          </span>
          <div className="min-w-0">
            <h1 className="font-display text-2xl font-extrabold text-ink-900 sm:text-[28px]">
              {td("nav.dashboard")}
            </h1>
            <p className="text-sm text-ink-500">{t("pageSub")}</p>
          </div>
        </div>
      </header>

      {/* Hero: greeting and key figures */}
      <section className="relative isolate overflow-hidden rounded-2xl bg-brand-950 px-5 py-6 text-white shadow-[0_18px_40px_rgb(46_16_101/0.25)] sm:px-8 sm:py-7">
        <Image
          src="/images/event-hero-concert.jpg"
          alt=""
          fill
          priority
          sizes="(min-width: 1024px) 75vw, 100vw"
          className="-z-10 object-cover object-[70%_center] opacity-60"
        />
        <div
          className="absolute inset-0 -z-10 bg-gradient-to-r from-brand-950 from-25% via-brand-900/85 to-brand-800/50"
          aria-hidden
        />
        <div className="flex flex-col gap-5 xl:flex-row xl:items-center xl:justify-between">
          <div className="min-w-0">
            <h2 className="font-display text-2xl font-extrabold sm:text-3xl">
              {t("helloShort", { name: firstName })} <span aria-hidden>👋</span>
            </h2>
            <p className="mt-1.5 max-w-xl text-sm text-white/80">
              {t("heroText", { org: data.organizer.name })}
            </p>
          </div>
          <ul className="grid grid-cols-3 gap-2 sm:flex sm:gap-3">
            {chips.map((c) => (
              <li
                key={c.label}
                className="min-w-0 rounded-xl bg-white/10 px-3 py-2.5 ring-1 ring-white/15 backdrop-blur sm:px-4"
              >
                <span className="block truncate font-display text-lg font-extrabold tabular-nums sm:text-xl">
                  {c.value}
                </span>
                <span className="block text-[11px] leading-tight text-white/75 sm:text-xs">
                  {c.label}
                </span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {data.organizer.status !== "verified" && (
        <p className="flex items-start gap-3 rounded-2xl bg-amber-50 px-4 py-3 text-sm text-amber-800 ring-1 ring-amber-100">
          <Clock3 className="mt-0.5 size-5 shrink-0" aria-hidden />
          {t("pendingNote")}
        </p>
      )}

      {/* Quick access */}
      <section>
        <SectionTitle
          title={t("quick")}
          sub={t("quickSub")}
          bar="bg-fuchsia-500"
        />
        <ul className="mt-3 grid grid-cols-2 gap-2.5 sm:flex sm:flex-wrap">
          {quick.map(({ href, icon: Icon, label, tone }) => (
            <li key={href}>
              <Link
                href={href}
                className="flex h-12 min-w-0 items-center gap-2.5 rounded-xl bg-white pl-2 pr-4 text-sm font-semibold text-ink-800 shadow-sm ring-1 ring-ink-100 transition duration-200 hover:-translate-y-0.5 hover:text-brand-700 hover:shadow-md hover:ring-brand-200"
              >
                <span
                  className={cn(
                    "grid size-8 place-items-center rounded-lg",
                    TONES[tone].tile,
                  )}
                >
                  <Icon className="size-[18px]" aria-hidden />
                </span>
                {label}
              </Link>
            </li>
          ))}
        </ul>
      </section>

      {/* Key figures */}
      <section>
        <SectionTitle
          title={t("perfTitle")}
          sub={t("perfSub")}
          bar="bg-brand-600"
        />
        <ul className="mt-3 grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
          {cards.map(({ href, icon: Icon, value, unit, label, hint, tone }) => (
            <li key={label} className="min-w-0">
              <Link
                href={href}
                className={cn(
                  "group relative flex h-full flex-col overflow-hidden rounded-2xl bg-gradient-to-br to-white to-60% p-4 shadow-sm ring-1 ring-ink-100 transition duration-200 hover:-translate-y-0.5 hover:shadow-md sm:p-5",
                  TONES[tone].glow,
                )}
              >
                <span
                  className={cn(
                    "absolute inset-x-0 top-0 h-1 bg-gradient-to-r",
                    TONES[tone].strip,
                  )}
                  aria-hidden
                />
                <ArrowUpRight
                  className="absolute right-3.5 top-4 size-4 text-ink-300 transition-colors group-hover:text-brand-600"
                  aria-hidden
                />
                <span
                  className={cn(
                    "grid size-11 place-items-center rounded-xl",
                    TONES[tone].tile,
                  )}
                >
                  <Icon className="size-[22px]" aria-hidden />
                </span>
                <span className="mt-4 block font-display text-2xl font-extrabold leading-tight tabular-nums text-ink-900 sm:text-[28px]">
                  {value}
                  {unit && (
                    <span className="ml-1 text-xs font-bold text-ink-500 sm:text-sm">
                      {unit}
                    </span>
                  )}
                </span>
                <span className="mt-0.5 block text-sm text-ink-600">
                  {label}
                </span>
                <span className="mt-2 block text-xs font-medium text-ink-400">
                  {hint}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <SectionTitle
        title={t("activityTitle")}
        sub={t("activitySub")}
        bar="bg-emerald-500"
      />

      <div className="-mt-4 grid grid-cols-1 gap-5 lg:-mt-5 lg:gap-6 xl:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)]">
        <Panel
          title={t("recentEvents")}
          icon={CalendarDays}
          action={
            <MoreLink href="/organizer/events">{t("viewAllEvents")}</MoreLink>
          }
        >
          {data.recent_events.length === 0 ? (
            <Empty icon={CalendarPlus} text={t("noEvents")} />
          ) : (
            <ul className="divide-y divide-ink-100">
              {data.recent_events.map((e) => {
                const img =
                  e.poster_url ??
                  `/images/categories/${CATEGORY_IMAGES.includes(e.category) ? e.category : "concert"}.jpg`;
                return (
                  <li
                    key={e.id}
                    className="flex items-center gap-3 py-3 first:pt-0 last:pb-0 sm:gap-4"
                  >
                    <span className="relative h-12 w-16 shrink-0 overflow-hidden rounded-lg bg-brand-100 sm:h-16 sm:w-24">
                      <Image
                        src={img}
                        alt=""
                        fill
                        sizes="96px"
                        className="object-cover"
                      />
                    </span>
                    <span className="min-w-0 flex-1">
                      <Link
                        href={`/events/${e.slug}`}
                        className="line-clamp-2 font-semibold leading-snug text-ink-900 hover:text-brand-700 sm:line-clamp-1"
                      >
                        {e.title}
                      </Link>
                      <span className="mt-1 flex flex-wrap gap-x-4 gap-y-0.5 text-xs text-ink-500">
                        {e.starts_at && (
                          <span className="flex items-center gap-1">
                            <CalendarDays
                              className="size-3.5 text-brand-500"
                              aria-hidden
                            />
                            {formatEventDate(e.starts_at, locale, false)}
                          </span>
                        )}
                        <span className="flex min-w-0 items-center gap-1">
                          <MapPin
                            className="size-3.5 shrink-0 text-brand-500"
                            aria-hidden
                          />
                          <span className="truncate">{e.venue}</span>
                        </span>
                      </span>
                    </span>
                    <span
                      className={cn(
                        "shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold ring-1",
                        STATUS_STYLE[e.status],
                      )}
                    >
                      {t(`status.${e.status}`)}
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </Panel>

        <OrdersPanel orders={data.recent_orders} />
      </div>

      <div>
        <Panel
          title={t("sales")}
          icon={TrendingUp}
          action={
            <label className="flex items-center gap-2 text-xs text-ink-500">
              <span className="sr-only">{t("period")}</span>
              <select
                value={days}
                onChange={(e) =>
                  setDays(Number(e.target.value) as (typeof PERIODS)[number])
                }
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
              <p className="font-display text-2xl font-extrabold tabular-nums text-ink-900 sm:text-3xl">
                {formatFcfa(sales.total, locale)}
              </p>
              {sales.change !== null && (
                <span
                  className={cn(
                    "mb-1 inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 text-xs font-semibold",
                    sales.change >= 0
                      ? "bg-emerald-50 text-emerald-700"
                      : "bg-red-50 text-red-700",
                  )}
                >
                  {sales.change >= 0 ? (
                    <ArrowUpRight className="size-3.5" aria-hidden />
                  ) : (
                    <ArrowDownRight className="size-3.5" aria-hidden />
                  )}
                  {sales.change > 0 ? "+" : ""}
                  {sales.change} %{" "}
                  <span className="sr-only">{t("vsPrevious")}</span>
                </span>
              )}
            </div>
            <p className="text-sm text-ink-500">{t("salesTotal")}</p>
            <div className="mt-4">
              {sales.total === 0 ? (
                <Empty
                  icon={TrendingUp}
                  text={t("noSales")}
                  hint={t("noSalesHint")}
                />
              ) : (
                <SalesChart series={sales.series} />
              )}
            </div>
          </div>
        </Panel>
      </div>
    </div>
  );
}

function OrdersPanel({ orders }: { orders: DashboardData["recent_orders"] }) {
  const t = useTranslations("dashboard.organizer");
  const locale = useLocale();
  return (
    <Panel
      title={t("orders")}
      icon={Ticket}
      action={
        <MoreLink href="/organizer/orders">{t("viewAllOrders")}</MoreLink>
      }
    >
      {orders.length === 0 ? (
        <Empty icon={Ticket} text={t("noOrders")} hint={t("noSalesHint")} />
      ) : (
        <ul className="divide-y divide-ink-100">
          {orders.map((o) => (
            <li
              key={o.reference}
              className="flex items-center gap-3 py-3 first:pt-0 last:pb-0"
            >
              <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand-50 text-sm font-bold text-brand-700">
                {initials(o.buyer)}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-semibold text-ink-900">
                  {o.buyer}
                </span>
                <span className="block truncate text-xs text-ink-500">
                  {o.event} · {t("ticketsCount", { count: o.tickets })} ·{" "}
                  {t(`channel.${o.channel === "pos" ? "pos" : "online"}`)}
                </span>
              </span>
              <span className="shrink-0 text-right">
                <span className="block text-sm font-semibold tabular-nums text-ink-900">
                  {formatFcfa(o.total, locale)}
                </span>
                {o.paid_at && (
                  <span className="block text-xs text-ink-400">
                    {new Intl.DateTimeFormat(
                      locale === "en" ? "en-GB" : "fr-FR",
                      {
                        day: "numeric",
                        month: "short",
                        hour: "2-digit",
                        minute: "2-digit",
                        timeZone: "Africa/Niamey",
                      },
                    ).format(new Date(o.paid_at))}
                  </span>
                )}
              </span>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}

function SectionTitle({
  title,
  sub,
  bar,
}: {
  title: string;
  sub: string;
  bar: string;
}) {
  return (
    <div className="flex items-stretch gap-3">
      <span className={cn("w-1 shrink-0 rounded-full", bar)} aria-hidden />
      <div>
        <h2 className="font-display text-lg font-extrabold leading-tight text-ink-900">
          {title}
        </h2>
        <p className="mt-0.5 text-sm text-ink-500">{sub}</p>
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
