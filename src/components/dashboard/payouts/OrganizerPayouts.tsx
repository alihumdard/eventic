"use client";

import { useCallback, useEffect, useState } from "react";
import Image from "next/image";
import { useLocale, useTranslations } from "next-intl";
import { Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Banknote, CalendarDays, CheckCircle2, ChevronRight, Clock3, Home, Loader2, PiggyBank, Send, Wallet, X } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { ApiError, api } from "@/lib/api";
import { cn } from "@/lib/cn";
import { categoryStyle } from "@/lib/event-media";
import { formatFcfa } from "@/lib/format";
import { DashboardShell } from "../DashboardShell";
import { Dialog, FIELD, Stat, Tips, dateTime } from "../list-ui";

const METHODS = ["wave", "airtel", "nita", "amana", "bank"] as const;
type Method = (typeof METHODS)[number];
type PayoutStatus = "requested" | "approved" | "paid" | "rejected" | "cancelled";
type Payout = { reference: string; amount: number; method: Method; account: string; status: PayoutStatus; requested_at: string; paid_at: string | null; transaction_ref: string | null; reason?: string | null };
type EventRow = { id: number; title: string; category: string; poster_url: string | null; starts_at: string | null; status: string; capacity: number; sold: number; gross: number; commission: number; net: number };
type Data = {
  summary: { sales: number; commission: number; earnings: number; paid_out: number; pending: number; balance: number; available: number };
  months: { month: string; net: number; gross: number }[];
  channels: { online: number; pos: number };
  events: EventRow[];
  payouts: Payout[];
  account: { method: Method | null; account: string | null; name: string | null };
  min_payout: number;
  commission_rate: number;
};

const PAYOUT_STYLE: Record<PayoutStatus, string> = {
  requested: "bg-amber-50 text-amber-700 ring-amber-200",
  approved: "bg-sky-50 text-sky-700 ring-sky-200",
  paid: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  rejected: "bg-red-50 text-red-700 ring-red-200",
  cancelled: "bg-ink-50 text-ink-600 ring-ink-200",
};

const EVENT_STYLE: Record<string, string> = {
  published: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  draft: "bg-ink-50 text-ink-600 ring-ink-200",
  ended: "bg-sky-50 text-sky-700 ring-sky-200",
  cancelled: "bg-red-50 text-red-700 ring-red-200",
};

/** Screen 30: earnings from the ledger, payout requests and their history. */
export function OrganizerPayouts() {
  return (
    <DashboardShell role="organizer">
      <PayoutsBody />
    </DashboardShell>
  );
}

function Pill({ cls, children }: { cls: string; children: React.ReactNode }) {
  return <span className={cn("inline-flex items-center whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ring-1", cls)}>{children}</span>;
}

function Card({ title, action, children, className }: { title: string; action?: React.ReactNode; children: React.ReactNode; className?: string }) {
  return (
    <section className={cn("rounded-2xl bg-white p-5 shadow-sm ring-1 ring-ink-100", className)}>
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 className="font-display text-base font-extrabold text-ink-900">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}

function PayoutsBody() {
  const t = useTranslations("dashboard.payouts");
  const td = useTranslations("dashboard");
  const te = useTranslations("dashboard.events");
  const locale = useLocale();
  const [data, setData] = useState<Data | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [requesting, setRequesting] = useState(false);
  const [cancelling, setCancelling] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      setData(await api<Data>("/organizer/payouts", { locale }));
    } catch (err) {
      setError(err instanceof Error ? err.message : td("retry"));
    }
  }, [locale, td]);

  useEffect(() => {
    load();
  }, [load]);

  async function cancel(ref: string) {
    setCancelling(ref);
    try {
      const res = await api<{ message: string }>(`/organizer/payouts/${ref}/cancel`, { method: "POST", locale });
      setNotice(res.message);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : td("retry"));
    } finally {
      setCancelling(null);
    }
  }

  const fc = (n: number) => formatFcfa(n, locale);
  const s = data?.summary;
  const canRequest = !!data && data.summary.available >= data.min_payout;
  const monthLabel = (m: string) =>
    new Intl.DateTimeFormat(locale === "en" ? "en-GB" : "fr-FR", { month: "short", timeZone: "UTC" }).format(new Date(m + "-01T00:00:00Z")).replace(".", "");
  const compact = (n: number) => new Intl.NumberFormat(locale === "en" ? "en-GB" : "fr-FR", { notation: "compact", maximumFractionDigits: 1 }).format(n);
  const donut = s
    ? [
        { key: "net", value: s.sales - s.commission, color: "var(--color-brand-600)" },
        { key: "commission", value: s.commission, color: "var(--color-amber-400)" },
      ]
    : [];
  const gross = data ? data.channels.online + data.channels.pos : 0;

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
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="font-display text-[26px] font-extrabold leading-tight sm:text-4xl">{t("title")}</h1>
            <p className="mt-1.5 max-w-xl text-sm text-white/85 sm:text-base">{t("sub")}</p>
          </div>
          <button
            type="button"
            onClick={() => setRequesting(true)}
            disabled={!canRequest}
            className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-white px-5 text-sm font-bold text-brand-700 shadow-sm transition-colors hover:bg-brand-50 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <Send className="size-4" aria-hidden />
            {t("request")}
          </button>
        </div>
      </section>

      {error && (
        <div role="alert" className="flex items-center justify-between gap-3 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700 ring-1 ring-red-200">
          {error}
          <button type="button" onClick={load} className="font-semibold underline">
            {td("retry")}
          </button>
        </div>
      )}
      {notice && (
        <div role="status" className="flex items-center justify-between gap-3 rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-700 ring-1 ring-emerald-200">
          <span className="flex items-center gap-2">
            <CheckCircle2 className="size-4 shrink-0" aria-hidden />
            {notice}
          </span>
          <button type="button" onClick={() => setNotice(null)} aria-label={t("close")}>
            <X className="size-4" aria-hidden />
          </button>
        </div>
      )}

      <div className="grid gap-3 sm:grid-cols-2 sm:gap-4 xl:grid-cols-4">
        <Stat icon={PiggyBank} tone="brand" value={s ? fc(s.earnings) : "—"} label={t("stats.earnings")} hint={t("stats.earningsHint")} />
        <Stat icon={CheckCircle2} tone="emerald" value={s ? fc(s.paid_out) : "—"} label={t("stats.paidOut")} />
        <Stat icon={Clock3} tone="amber" value={s ? fc(s.pending) : "—"} label={t("stats.pending")} />
        <Stat icon={Wallet} tone="brand" value={s ? fc(s.available) : "—"} label={t("stats.available")} />
      </div>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)_minmax(0,1fr)]">
        <Card title={t("chart.title")}>
          <div className="h-56" role="img" aria-label={t("chart.label")}>
            {data && (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.months} margin={{ top: 8, right: 4, bottom: 0, left: 0 }}>
                  <CartesianGrid vertical={false} stroke="var(--color-ink-100)" />
                  <XAxis dataKey="month" tickFormatter={monthLabel} tick={{ fontSize: 12, fill: "var(--color-ink-500)" }} tickLine={false} axisLine={{ stroke: "var(--color-ink-200)" }} />
                  <YAxis tickFormatter={compact} tick={{ fontSize: 12, fill: "var(--color-ink-500)" }} tickLine={false} axisLine={false} width={44} allowDecimals={false} />
                  <Tooltip
                    cursor={{ fill: "var(--color-brand-50)" }}
                    content={({ active, payload }) => {
                      if (!active || !payload?.length) return null;
                      const p = payload[0]!.payload as Data["months"][number];
                      return (
                        <div className="rounded-xl bg-white px-3 py-2 text-xs shadow-lg ring-1 ring-ink-100">
                          <p className="font-semibold capitalize text-ink-900">{monthLabel(p.month)}</p>
                          <p className="text-ink-600">
                            {t("chart.net")} : <b className="tabular-nums text-brand-700">{fc(p.net)}</b>
                          </p>
                          <p className="text-ink-500">
                            {t("chart.gross")} : <span className="tabular-nums">{fc(p.gross)}</span>
                          </p>
                        </div>
                      );
                    }}
                  />
                  <Bar dataKey="net" fill="var(--color-brand-500)" radius={[6, 6, 0, 0]} maxBarSize={40} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
          <p className="mt-2 text-xs text-ink-500">{t("chart.note")}</p>
        </Card>

        <Card title={t("breakdown.title")}>
          {s && s.sales > 0 ? (
            <>
              <div className="relative mx-auto size-40">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={donut} dataKey="value" innerRadius="68%" outerRadius="100%" startAngle={90} endAngle={-270} stroke="none">
                      {donut.map((d) => (
                        <Cell key={d.key} fill={d.color} />
                      ))}
                    </Pie>
                  </PieChart>
                </ResponsiveContainer>
                <div className="absolute inset-0 grid place-items-center text-center">
                  <div>
                    <p className="text-[11px] text-ink-500">{t("breakdown.sales")}</p>
                    <p className="font-display text-sm font-extrabold tabular-nums text-ink-900">{fc(s.sales)}</p>
                  </div>
                </div>
              </div>
              <ul className="mt-4 space-y-2 text-sm">
                <li className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-2 text-ink-600">
                    <span className="size-2.5 rounded-full bg-brand-600" aria-hidden />
                    {t("breakdown.net")}
                  </span>
                  <b className="tabular-nums text-ink-900">{fc(s.sales - s.commission)}</b>
                </li>
                <li className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-2 text-ink-600">
                    <span className="size-2.5 rounded-full bg-amber-400" aria-hidden />
                    {t("breakdown.commission", { rate: data!.commission_rate })}
                  </span>
                  <b className="tabular-nums text-ink-900">{fc(s.commission)}</b>
                </li>
              </ul>
              {gross > 0 && (
                <div className="mt-4 border-t border-ink-100 pt-3">
                  <p className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-ink-500">{t("breakdown.channels")}</p>
                  <div className="flex h-2 overflow-hidden rounded-full bg-ink-100">
                    <span className="bg-brand-500" style={{ width: `${(data!.channels.online / gross) * 100}%` }} />
                    <span className="bg-emerald-500" style={{ width: `${(data!.channels.pos / gross) * 100}%` }} />
                  </div>
                  <div className="mt-1.5 flex justify-between gap-2 text-xs text-ink-600">
                    <span>
                      {t("breakdown.online")} · <b className="tabular-nums">{fc(data!.channels.online)}</b>
                    </span>
                    <span>
                      {t("breakdown.pos")} · <b className="tabular-nums">{fc(data!.channels.pos)}</b>
                    </span>
                  </div>
                </div>
              )}
            </>
          ) : (
            <p className="py-10 text-center text-sm text-ink-500">{data ? t("empty") : <Loader2 className="mx-auto size-5 animate-spin text-brand-500" />}</p>
          )}
        </Card>

        <Card title={t("box.title")} className="flex flex-col">
          <p className="text-xs text-ink-500">{t("box.available")}</p>
          <p className="font-display text-3xl font-extrabold tabular-nums text-brand-700">{s ? fc(s.available) : "—"}</p>
          <button
            type="button"
            onClick={() => setRequesting(true)}
            disabled={!canRequest}
            className="mt-4 inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-brand-600 px-5 text-sm font-bold text-white transition-colors hover:bg-brand-700 disabled:cursor-not-allowed disabled:bg-ink-200 disabled:text-ink-500"
          >
            <Send className="size-4" aria-hidden />
            {t("request")}
          </button>
          <dl className="mt-4 space-y-2 text-sm">
            <div className="flex justify-between gap-2">
              <dt className="text-ink-500">{t("box.min")}</dt>
              <dd className="font-semibold tabular-nums text-ink-900">{data ? fc(data.min_payout) : "—"}</dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-ink-500">{t("box.method")}</dt>
              <dd className="truncate font-semibold text-ink-900">{data?.account.method ? t(`methods.${data.account.method}`) : t("box.noMethod")}</dd>
            </div>
          </dl>
          {data && !canRequest && <p className="mt-3 rounded-xl bg-ink-50 px-3 py-2 text-xs text-ink-600">{t("box.belowMin", { min: fc(data.min_payout) })}</p>}
          <p className="mt-auto pt-3 text-xs text-ink-500">{t("box.how")}</p>
        </Card>
      </div>

      <Card title={t("events.title")}>
        {data && data.events.length === 0 ? (
          <p className="py-6 text-center text-sm text-ink-500">{t("empty")}</p>
        ) : (
          <div className="-mx-5 overflow-x-auto">
            <table className="w-full min-w-[760px] text-sm">
              <thead className="bg-ink-50/70 text-left text-xs font-semibold uppercase tracking-wide text-ink-500">
                <tr>
                  <th className="px-5 py-3">{t("events.event")}</th>
                  <th className="px-3 py-3">{t("events.sold")}</th>
                  <th className="px-3 py-3 text-right">{t("events.gross")}</th>
                  <th className="px-3 py-3 text-right">{t("events.commission")}</th>
                  <th className="px-3 py-3 text-right">{t("events.net")}</th>
                  <th className="px-5 py-3">{t("events.status")}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ink-100">
                {data?.events.map((e) => {
                  const cat = categoryStyle(e.category);
                  return (
                    <tr key={e.id}>
                      <td className="px-5 py-3">
                        <div className="flex min-w-0 items-center gap-3">
                          <span className={cn("relative h-10 w-14 shrink-0 overflow-hidden rounded-md bg-gradient-to-br", cat.bg)}>
                            {e.poster_url ? (
                              <Image src={e.poster_url} alt="" fill sizes="56px" className="object-cover" unoptimized />
                            ) : cat.image ? (
                              <Image src={cat.image} alt="" fill sizes="56px" className="object-cover opacity-70" />
                            ) : null}
                          </span>
                          <div className="min-w-0">
                            <p className="truncate font-semibold text-ink-900">{e.title}</p>
                            {e.starts_at && (
                              <p className="flex items-center gap-1 text-xs text-ink-500">
                                <CalendarDays className="size-3.5" aria-hidden />
                                {dateTime(e.starts_at, locale).date}
                              </p>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="px-3 py-3 tabular-nums text-ink-700">
                        {e.sold} / {e.capacity}
                      </td>
                      <td className="px-3 py-3 text-right tabular-nums text-ink-700">{fc(e.gross)}</td>
                      <td className="px-3 py-3 text-right tabular-nums text-ink-500">{e.commission ? `−${fc(e.commission)}` : fc(0)}</td>
                      <td className="px-3 py-3 text-right font-semibold tabular-nums text-ink-900">{fc(e.net)}</td>
                      <td className="px-5 py-3">
                        <Pill cls={EVENT_STYLE[e.status] ?? EVENT_STYLE.draft!}>{te.has(`status.${e.status}`) ? te(`status.${e.status}`) : e.status}</Pill>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Card title={t("history.title")}>
        {data && data.payouts.length === 0 ? (
          <p className="py-6 text-center text-sm text-ink-500">{t("history.empty")}</p>
        ) : (
          <ul className="divide-y divide-ink-100">
            {data?.payouts.map((p) => {
              const d = dateTime(p.requested_at, locale);
              return (
                <li key={p.reference} className="flex flex-wrap items-center gap-x-4 gap-y-2 py-3">
                  <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-600">
                    <Banknote className="size-5" aria-hidden />
                  </span>
                  <div className="min-w-[12rem] flex-1">
                    <p className="font-semibold tabular-nums text-ink-900">{fc(p.amount)}</p>
                    <p className="truncate text-xs text-ink-500">
                      {p.reference} · {t(`methods.${p.method}`)} {p.account} · {d.date} {d.time}
                    </p>
                    {p.status === "rejected" && p.reason && <p className="mt-0.5 text-xs text-red-700">{t("history.reason", { reason: p.reason })}</p>}
                    {p.status === "paid" && p.transaction_ref && <p className="mt-0.5 text-xs text-emerald-700">{t("history.transfer", { ref: p.transaction_ref })}</p>}
                  </div>
                  <Pill cls={PAYOUT_STYLE[p.status]}>{t(`status.${p.status}`)}</Pill>
                  {p.status === "requested" && (
                    <button
                      type="button"
                      onClick={() => cancel(p.reference)}
                      disabled={cancelling === p.reference}
                      className="inline-flex h-9 items-center gap-1.5 rounded-lg px-3 text-xs font-semibold text-red-700 ring-1 ring-red-200 hover:bg-red-50 disabled:opacity-50"
                    >
                      {cancelling === p.reference && <Loader2 className="size-3.5 animate-spin" aria-hidden />}
                      {t("history.cancel")}
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </Card>

      <Tips title={t("tips.title")} tips={[t("tips.a"), t("tips.b"), t("tips.c")]} />

      {requesting && data && (
        <RequestDialog
          data={data}
          onClose={() => setRequesting(false)}
          onDone={async (msg) => {
            setRequesting(false);
            setNotice(msg);
            await load();
          }}
        />
      )}
    </div>
  );
}

function RequestDialog({ data, onClose, onDone }: { data: Data; onClose: () => void; onDone: (message: string) => void }) {
  const t = useTranslations("dashboard.payouts");
  const locale = useLocale();
  const [amount, setAmount] = useState(String(data.summary.available));
  const [method, setMethod] = useState<Method>(data.account.method ?? "wave");
  const [account, setAccount] = useState(data.account.account ?? "");
  const [name, setName] = useState(data.account.name ?? "");
  const [remember, setRemember] = useState(true);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErrors({});
    try {
      const res = await api<{ message: string }>("/organizer/payouts", {
        method: "POST",
        locale,
        body: { amount: Number(amount.replace(/\s/g, "")) || 0, method, account, account_name: name, remember },
      });
      onDone(res.message);
    } catch (err) {
      if (err instanceof ApiError && Object.keys(err.errors).length) {
        setErrors(Object.fromEntries(Object.entries(err.errors).map(([k, v]) => [k, v[0] ?? ""])));
      } else {
        setErrors({ form: err instanceof Error ? err.message : t("error") });
      }
    } finally {
      setBusy(false);
    }
  }

  const err = (k: string) => errors[k] && <p className="mt-1 text-xs text-red-600">{errors[k]}</p>;
  const bank = method === "bank";

  return (
    <Dialog labelledBy="payout-title" onClose={onClose}>
      <form onSubmit={submit} className="p-5 sm:p-7" noValidate>
        <div className="mb-5 flex items-start justify-between gap-3">
          <div>
            <h2 id="payout-title" className="font-display text-xl font-extrabold text-ink-900">
              {t("form.title")}
            </h2>
            <p className="mt-1 text-sm text-ink-500">{t("form.sub", { available: formatFcfa(data.summary.available, locale), min: formatFcfa(data.min_payout, locale) })}</p>
          </div>
          <button type="button" onClick={onClose} aria-label={t("close")} className="grid size-9 shrink-0 place-items-center rounded-full text-ink-500 hover:bg-ink-100">
            <X className="size-5" aria-hidden />
          </button>
        </div>

        {errors.form && (
          <p role="alert" className="mb-4 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700 ring-1 ring-red-200">
            {errors.form}
          </p>
        )}

        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block sm:col-span-2">
            <span className="mb-1.5 block text-sm font-semibold text-ink-800">{t("form.amount")}</span>
            <div className="relative">
              <input inputMode="numeric" value={amount} onChange={(e) => setAmount(e.target.value.replace(/[^\d\s]/g, ""))} className={cn(FIELD, "pr-16 tabular-nums")} aria-invalid={!!errors.amount} />
              <span className="pointer-events-none absolute inset-y-0 right-3.5 grid place-items-center text-sm font-semibold text-ink-500">FCFA</span>
            </div>
            {err("amount")}
          </label>

          <fieldset className="sm:col-span-2">
            <legend className="mb-1.5 block text-sm font-semibold text-ink-800">{t("form.method")}</legend>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
              {METHODS.map((m) => (
                <label
                  key={m}
                  className={cn(
                    "flex h-11 cursor-pointer items-center justify-center rounded-xl px-2 text-center text-xs font-semibold ring-1 transition-colors",
                    method === m ? "bg-brand-50 text-brand-700 ring-2 ring-brand-500" : "text-ink-700 ring-ink-200 hover:bg-ink-50",
                  )}
                >
                  <input type="radio" name="method" value={m} checked={method === m} onChange={() => setMethod(m)} className="sr-only" />
                  {t(`methods.${m}`)}
                </label>
              ))}
            </div>
            {err("method")}
          </fieldset>

          <label className="block">
            <span className="mb-1.5 block text-sm font-semibold text-ink-800">{bank ? t("form.iban") : t("form.phone")}</span>
            <input
              value={account}
              onChange={(e) => setAccount(e.target.value)}
              inputMode={bank ? "text" : "tel"}
              placeholder={bank ? "NE… / RIB" : "+227 90 00 00 00"}
              className={FIELD}
              aria-invalid={!!errors.account}
            />
            {err("account")}
          </label>
          <label className="block">
            <span className="mb-1.5 block text-sm font-semibold text-ink-800">{t("form.name")}</span>
            <input value={name} onChange={(e) => setName(e.target.value)} className={FIELD} aria-invalid={!!errors.account_name} autoComplete="name" />
            {err("account_name")}
          </label>

          <label className="flex items-center gap-2.5 text-sm text-ink-700 sm:col-span-2">
            <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} className="size-4 rounded accent-brand-600" />
            {t("form.remember")}
          </label>
        </div>

        <p className="mt-5 rounded-xl bg-brand-50/70 px-4 py-3 text-xs text-brand-800 ring-1 ring-brand-100">{t("box.how")}</p>

        <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button type="button" onClick={onClose} className="h-11 rounded-xl px-5 text-sm font-semibold text-ink-700 ring-1 ring-ink-200 hover:bg-ink-50">
            {t("form.cancel")}
          </button>
          <button type="submit" disabled={busy} className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-brand-600 px-6 text-sm font-bold text-white hover:bg-brand-700 disabled:opacity-60">
            {busy ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <Send className="size-4" aria-hidden />}
            {t("form.submit")}
          </button>
        </div>
      </form>
    </Dialog>
  );
}
