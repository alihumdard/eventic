"use client";

import { useEffect, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { ArrowDownRight, ArrowUpRight, BadgePercent, Banknote, Building2, CalendarCheck, CreditCard, Loader2, Receipt, Ticket, TrendingUp, Trophy, Wallet } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { api } from "@/lib/api";
import { cn } from "@/lib/cn";
import { formatFcfa } from "@/lib/format";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { dateTime } from "@/components/dashboard/list-ui";
import { AdminHero, Card } from "./admin-ui";

type Point = { date: string; gross: number; commission: number; orders: number };
type Data = {
  period: { days: number; granularity: "day" | "month" };
  totals: { gross: number; commission: number; orders: number; tickets: number; change: { gross: number | null; commission: number | null; orders: number | null } };
  platform: { active_events: number; organizers: number; organizers_pending: number; payouts_requested: number; payouts_to_pay: number; balances: number };
  series: Point[];
  providers: { provider: string; count: number; amount: number }[];
  top_events: { id: number; title: string; organizer: string | null; gross: number; commission: number; orders: number }[];
  top_organizers: { id: number; name: string; gross: number; commission: number }[];
  recent: { reference: string; event: string | null; buyer: string; channel: string; total: number; commission: number; paid_at: string | null }[];
};

const PERIODS = [7, 30, 90, 365] as const;
const PROVIDER: Record<string, string> = { wave: "Wave", airtel: "Airtel Money", nita: "NITA", amana: "AMANA" };

/** N1: super admin dashboard. */
export function AdminDashboard() {
  return (
    <DashboardShell role="super_admin">
      <Body />
    </DashboardShell>
  );
}

function Body() {
  const t = useTranslations("dashboard.admin.home");
  const td = useTranslations("dashboard");
  const locale = useLocale();
  const [days, setDays] = useState<(typeof PERIODS)[number]>(30);
  const [data, setData] = useState<Data | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [metric, setMetric] = useState<"gross" | "commission">("gross");

  useEffect(() => {
    let live = true;
    api<Data>(`/admin/dashboard?days=${days}`, { locale })
      .then((d) => live && (setData(d), setError(null)))
      .catch((e) => live && setError(e instanceof Error ? e.message : td("retry")));
    return () => {
      live = false;
    };
  }, [days, locale, td]);

  const tag = locale === "en" ? "en-US" : "fr-FR";
  const fc = (n: number) => formatFcfa(n, locale);
  const nf = (n: number) => n.toLocaleString(tag);
  const compact = (n: number) => new Intl.NumberFormat(tag, { notation: "compact", maximumFractionDigits: 1 }).format(n);
  const label = (d: string, long = false) => {
    const monthly = data?.period.granularity === "month";
    const date = new Date(monthly ? `${d}-01T12:00:00` : `${d}T12:00:00`);
    return new Intl.DateTimeFormat(tag, monthly ? { month: long ? "long" : "short", year: long ? "numeric" : undefined } : { day: "numeric", month: "short" }).format(date);
  };

  return (
    <div className="space-y-6">
      <AdminHero a={t("titleA")} b={t("titleB")} sub={t("sub")}>
        <div className="flex rounded-xl bg-white/10 p-1 ring-1 ring-white/20" role="radiogroup" aria-label={t("period")}>
          {PERIODS.map((p) => (
            <button key={p} type="button" role="radio" aria-checked={days === p} onClick={() => setDays(p)} className={cn("h-9 rounded-lg px-3 text-sm font-semibold", days === p ? "bg-white text-brand-800" : "text-white/85 hover:bg-white/10")}>
              {t(`periods.${p}`)}
            </button>
          ))}
        </div>
      </AdminHero>

      {error && <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700 ring-1 ring-red-200">{error}</p>}

      {!data ? (
        <div className="grid h-64 place-items-center rounded-2xl bg-white shadow-sm ring-1 ring-ink-100">
          <Loader2 className="size-6 animate-spin text-brand-500" aria-hidden />
        </div>
      ) : (
        <>
          <div className="grid gap-3 sm:grid-cols-2 sm:gap-4 xl:grid-cols-4">
            <Kpi icon={Receipt} tone="bg-brand-50 text-brand-600" value={fc(data.totals.gross)} label={t("kpi.gross")} change={data.totals.change.gross} />
            <Kpi icon={BadgePercent} tone="bg-emerald-50 text-emerald-600" value={fc(data.totals.commission)} label={t("kpi.commission")} change={data.totals.change.commission} />
            <Kpi icon={CreditCard} tone="bg-amber-50 text-amber-600" value={nf(data.totals.orders)} label={t("kpi.orders")} change={data.totals.change.orders} />
            <Kpi icon={Ticket} tone="bg-sky-50 text-sky-600" value={nf(data.totals.tickets)} label={t("kpi.tickets")} />
          </div>

          <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
            <Card
              title={t("trend.title")}
              icon={TrendingUp}
              action={
                <div className="flex rounded-lg bg-ink-50 p-0.5 text-xs font-semibold" role="radiogroup" aria-label={t("trend.title")}>
                  {(["gross", "commission"] as const).map((m) => (
                    <button key={m} type="button" role="radio" aria-checked={metric === m} onClick={() => setMetric(m)} className={cn("h-8 rounded-md px-3", metric === m ? "bg-white text-brand-700 shadow-sm" : "text-ink-600")}>
                      {t(`trend.${m}`)}
                    </button>
                  ))}
                </div>
              }
            >
              <div className="h-64" role="img" aria-label={t("trend.title")}>
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={data.series} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
                    <defs>
                      <linearGradient id="adminFill" x1="0" y1="0" x2="0" y2="1">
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
                              {t("trend.gross")} : <b>{fc(p.gross)}</b>
                            </p>
                            <p className="tabular-nums text-emerald-700">
                              {t("trend.commission")} : <b>{fc(p.commission)}</b>
                            </p>
                            <p className="tabular-nums text-ink-600">{t("trend.orders", { count: p.orders })}</p>
                          </div>
                        );
                      }}
                    />
                    <Area type="monotone" dataKey={metric} stroke="var(--color-brand-600)" strokeWidth={2} fill="url(#adminFill)" dot={data.series.length <= 31 ? { r: 3, fill: "var(--color-brand-600)", strokeWidth: 0 } : false} activeDot={{ r: 4 }} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </Card>

            <Card title={t("platform.title")} icon={Building2}>
              <ul className="space-y-2.5 text-sm">
                <PlatformRow icon={CalendarCheck} label={t("platform.events")} value={nf(data.platform.active_events)} />
                <PlatformRow icon={Building2} label={t("platform.organizers")} value={nf(data.platform.organizers)} />
                <PlatformRow
                  icon={Building2}
                  label={t("platform.pending")}
                  value={nf(data.platform.organizers_pending)}
                  href={data.platform.organizers_pending ? "/admin/organizers?status=pending" : undefined}
                  alert={data.platform.organizers_pending > 0}
                  linkLabel={t("platform.review")}
                />
                <PlatformRow
                  icon={Wallet}
                  label={t("platform.payouts", { count: data.platform.payouts_requested })}
                  value={fc(data.platform.payouts_to_pay)}
                  href={data.platform.payouts_requested ? "/admin/payouts?status=requested" : undefined}
                  alert={data.platform.payouts_requested > 0}
                  linkLabel={t("platform.review")}
                />
                <PlatformRow icon={Banknote} label={t("platform.balances")} value={fc(data.platform.balances)} hint={t("platform.balancesHint")} />
              </ul>
            </Card>
          </div>

          <div className="grid items-start gap-6 lg:grid-cols-2 xl:grid-cols-3">
            <Card title={t("top.events")} icon={Trophy}>
              <Ranked rows={data.top_events.map((e) => ({ key: e.id, name: e.title, sub: e.organizer ?? "", value: fc(e.gross), extra: t("top.commission", { amount: fc(e.commission) }) }))} empty={t("empty")} />
            </Card>
            <Card title={t("top.organizers")} icon={Building2}>
              <Ranked rows={data.top_organizers.map((o) => ({ key: o.id, name: o.name, sub: "", value: fc(o.gross), extra: t("top.commission", { amount: fc(o.commission) }) }))} empty={t("empty")} />
            </Card>
            <Card title={t("providers.title")} icon={CreditCard} className="lg:col-span-2 xl:col-span-1">
              {data.providers.length === 0 ? (
                <p className="text-sm text-ink-500">{t("empty")}</p>
              ) : (
                <ul className="space-y-3">
                  {data.providers.map((p) => {
                    const total = data.providers.reduce((a, x) => a + x.amount, 0) || 1;
                    const pct = Math.round((p.amount / total) * 100);
                    return (
                      <li key={p.provider}>
                        <div className="flex justify-between gap-3 text-sm">
                          <span className="text-ink-700">
                            {p.provider === "cash" ? t("providers.cash") : (PROVIDER[p.provider] ?? p.provider)} <span className="text-ink-400">({nf(p.count)})</span>
                          </span>
                          <span className="whitespace-nowrap font-semibold tabular-nums text-ink-900">{fc(p.amount)}</span>
                        </div>
                        <div className="mt-1 h-2 overflow-hidden rounded-full bg-ink-100">
                          <div className="h-full rounded-full bg-brand-500" style={{ width: `${pct}%` }} />
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </Card>
          </div>

          <Card title={t("recent.title")} icon={Receipt}>
            {data.recent.length === 0 ? (
              <p className="text-sm text-ink-500">{t("empty")}</p>
            ) : (
              <ul className="divide-y divide-ink-100">
                {data.recent.map((o) => (
                  <li key={o.reference} className="flex flex-wrap items-center gap-x-4 gap-y-1 py-2.5 text-sm">
                    <div className="min-w-[12rem] flex-1">
                      <p className="font-semibold text-ink-900">
                        {o.reference} <span className="font-normal text-ink-500">· {o.buyer}</span>
                      </p>
                      <p className="text-xs text-ink-500">
                        {o.event} · {t(`channels.${o.channel === "pos" ? "pos" : "online"}`)}
                        {o.paid_at ? ` · ${dateTime(o.paid_at, locale).date} ${dateTime(o.paid_at, locale).time}` : ""}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="whitespace-nowrap font-semibold tabular-nums text-ink-900">{fc(o.total)}</p>
                      <p className="whitespace-nowrap text-xs tabular-nums text-emerald-700">+ {fc(o.commission)}</p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </>
      )}
    </div>
  );
}

function Kpi({ icon: Icon, tone, value, label, change }: { icon: typeof Receipt; tone: string; value: string; label: string; change?: number | null }) {
  const t = useTranslations("dashboard.admin.home");
  return (
    <div className="flex items-center gap-3 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-ink-100">
      <span className={cn("grid size-11 shrink-0 place-items-center rounded-xl", tone)}>
        <Icon className="size-5" aria-hidden />
      </span>
      <div className="min-w-0">
        <p className="whitespace-nowrap font-display text-xl font-extrabold tabular-nums text-ink-900">{value}</p>
        <p className="text-xs leading-tight text-ink-500">{label}</p>
        {change !== undefined && (
          <p className={cn("mt-0.5 inline-flex items-center gap-0.5 text-xs font-semibold", change === null ? "text-ink-400" : change >= 0 ? "text-emerald-600" : "text-red-600")}>
            {change === null ? (
              t("kpi.noPrev")
            ) : (
              <>
                {change >= 0 ? <ArrowUpRight className="size-3.5" aria-hidden /> : <ArrowDownRight className="size-3.5" aria-hidden />}
                {t("kpi.change", { value: Math.abs(change) })}
              </>
            )}
          </p>
        )}
      </div>
    </div>
  );
}

function PlatformRow({ icon: Icon, label, value, href, alert, linkLabel, hint }: { icon: typeof Receipt; label: string; value: string; href?: string; alert?: boolean; linkLabel?: string; hint?: string }) {
  return (
    <li className={cn("flex items-center gap-3 rounded-xl px-3 py-2.5", alert ? "bg-amber-50 ring-1 ring-amber-200" : "bg-ink-50")}>
      <Icon className={cn("size-4 shrink-0", alert ? "text-amber-600" : "text-ink-400")} aria-hidden />
      <div className="min-w-0 flex-1">
        <p className="text-ink-700">{label}</p>
        {hint && <p className="text-xs text-ink-500">{hint}</p>}
        {href && (
          <Link href={href} className="text-xs font-semibold text-brand-700 hover:underline">
            {linkLabel}
          </Link>
        )}
      </div>
      <span className="whitespace-nowrap font-semibold tabular-nums text-ink-900">{value}</span>
    </li>
  );
}

function Ranked({ rows, empty }: { rows: { key: number; name: string; sub: string; value: string; extra: string }[]; empty: string }) {
  if (!rows.length) return <p className="text-sm text-ink-500">{empty}</p>;
  return (
    <ol className="space-y-3">
      {rows.map((r, i) => (
        <li key={r.key} className="flex items-center gap-3">
          <span className={cn("grid size-8 shrink-0 place-items-center rounded-full text-sm font-bold", i === 0 ? "bg-amber-100 text-amber-700" : "bg-ink-100 text-ink-600")}>{i + 1}</span>
          <div className="min-w-0 flex-1">
            <p className="line-clamp-2 text-sm font-semibold leading-snug text-ink-900">{r.name}</p>
            {r.sub && <p className="truncate text-xs text-ink-500">{r.sub}</p>}
          </div>
          <div className="text-right">
            <p className="whitespace-nowrap text-sm font-semibold tabular-nums text-ink-900">{r.value}</p>
            <p className="whitespace-nowrap text-xs tabular-nums text-emerald-700">{r.extra}</p>
          </div>
        </li>
      ))}
    </ol>
  );
}
