"use client";

import { useCallback, useEffect, useState } from "react";
import Image from "next/image";
import { useLocale, useTranslations } from "next-intl";
import { ArrowLeft, Banknote, CheckCircle2, ClipboardCheck, History, Loader2, Printer, Receipt, Smartphone, Store, Ticket } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { api } from "@/lib/api";
import { cn } from "@/lib/cn";
import { formatFcfa } from "@/lib/format";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { FIELD, Tips, dateTime } from "@/components/dashboard/list-ui";
import { PROVIDER_LABEL, openPdf } from "./pos-lib";
import { PosStat } from "./PosScreen";
import type { PosReport, PosSession, PosState } from "./pos-lib";

/** Screen N3: close the till, count the cash, print the end-of-day report; history of past tills. */
export function PosClose() {
  return (
    <DashboardShell role={["box_office", "organizer"]}>
      <CloseBody />
    </DashboardShell>
  );
}

function CloseBody() {
  const t = useTranslations("dashboard.pos");
  const td = useTranslations("dashboard");
  const locale = useLocale();
  const [state, setState] = useState<PosState | null>(null);
  const [sessions, setSessions] = useState<PosSession[] | null>(null);
  const [report, setReport] = useState<PosReport | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const [s, h] = await Promise.all([api<PosState>("/pos", { locale }), api<{ data: PosSession[] }>("/pos/sessions", { locale })]);
      setState(s);
      setSessions(h.data);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : td("retry"));
    }
  }, [locale, td]);

  useEffect(() => {
    load();
  }, [load]);

  async function showReport(id: number) {
    try {
      const r = await api<{ report: PosReport }>(`/pos/sessions/${id}/report`, { locale });
      setReport(r.report);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      setError(err instanceof Error ? err.message : td("retry"));
    }
  }

  return (
    <div className="space-y-6">
      <section className="relative isolate overflow-hidden rounded-2xl bg-brand-950 px-5 py-6 text-white sm:px-8 sm:py-7">
        <Image src="/images/event-hero-concert.jpg" alt="" fill priority sizes="(min-width: 1024px) 75vw, 100vw" className="-z-10 object-cover object-[70%_center] opacity-70" />
        <div className="absolute inset-0 -z-10 bg-gradient-to-r from-brand-950 from-30% via-brand-950/80 to-brand-900/30" aria-hidden />
        <Link href="/pos" className="mb-2 inline-flex items-center gap-1.5 text-sm font-semibold text-white/80 hover:text-white">
          <ArrowLeft className="size-4" aria-hidden />
          {t("closing.back")}
        </Link>
        <h1 className="font-display text-[26px] font-extrabold leading-tight sm:text-4xl">
          {t("closing.titleA")} <span className="text-fuchsia-300">{t("closing.titleB")}</span>
        </h1>
        <p className="mt-1.5 max-w-xl text-sm text-white/85 sm:text-base">{t("closing.sub")}</p>
      </section>

      {error && (
        <div role="alert" className="flex items-center justify-between gap-3 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700 ring-1 ring-red-200">
          {error}
          <button type="button" onClick={load} className="font-semibold underline">
            {td("retry")}
          </button>
        </div>
      )}

      {!state || !sessions ? (
        <div className="grid h-48 place-items-center rounded-2xl bg-white shadow-sm ring-1 ring-ink-100">
          <Loader2 className="size-6 animate-spin text-brand-500" aria-hidden />
        </div>
      ) : (
        <>
          {report ? (
            <ReportView report={report} onDone={() => setReport(null)} />
          ) : state.session ? (
            <CloseForm
              session={state.session}
              onClosed={(r) => {
                setReport(r);
                load();
              }}
            />
          ) : (
            <div className="rounded-2xl bg-white px-5 py-8 text-center shadow-sm ring-1 ring-ink-100">
              <Store className="mx-auto size-10 text-brand-300" aria-hidden />
              <p className="mt-3 font-semibold text-ink-900">{t("closing.noneTitle")}</p>
              <p className="mx-auto mt-1 max-w-sm text-sm text-ink-500">{t("closing.noneText")}</p>
              <Link href="/pos" className="mt-4 inline-flex h-11 items-center gap-2 rounded-xl bg-brand-600 px-5 text-sm font-bold text-white hover:bg-brand-700">
                <Store className="size-4" aria-hidden />
                {t("closing.openOne")}
              </Link>
            </div>
          )}
          <SessionHistory sessions={sessions} onShow={showReport} />
        </>
      )}
      <Tips title={t("closing.tipsTitle")} tips={[t("closing.tipA"), t("closing.tipB"), t("closing.tipC")]} />
    </div>
  );
}

const parseAmount = (s: string) => Number(s.replace(/\s/g, "")) || 0;

function CloseForm({ session, onClosed }: { session: PosSession; onClosed: (r: PosReport) => void }) {
  const t = useTranslations("dashboard.pos");
  const locale = useLocale();
  const [counted, setCounted] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirm, setConfirm] = useState(false);
  const fc = (n: number) => formatFcfa(n, locale);
  const expected = session.opening_float + session.totals.cash;
  const diff = counted.trim() === "" ? null : parseAmount(counted) - expected;
  const pending = (session.recent ?? []).filter((o) => o.status === "pending").length;

  async function close() {
    setBusy(true);
    setError(null);
    try {
      const r = await api<{ report: PosReport }>("/pos/session/close", { method: "POST", locale, body: { counted_cash: parseAmount(counted), note: note || null } });
      onClosed(r.report);
    } catch (e) {
      setError(e instanceof Error ? e.message : t("error"));
      setBusy(false);
      setConfirm(false);
    }
  }

  return (
    <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_24rem]">
      <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-ink-100">
        <h2 className="font-display text-lg font-extrabold text-ink-900">{session.event.title}</h2>
        <p className="mt-0.5 text-sm text-ink-500">{session.opened_at && t("event.opened", { time: dateTime(session.opened_at, locale).time })}</p>
        <div className="mt-4 grid grid-cols-2 gap-3 2xl:grid-cols-4">
          <PosStat icon={Ticket} tone="brand" value={String(session.totals.tickets)} label={t("stats.tickets")} />
          <PosStat icon={Receipt} tone="emerald" value={fc(session.totals.total)} label={t("stats.total")} />
          <PosStat icon={Banknote} tone="amber" value={fc(session.totals.cash)} label={t("stats.cash")} />
          <PosStat icon={Smartphone} tone="brand" value={fc(session.totals.mobile)} label={t("stats.mobile")} />
        </div>
        {(session.totals.providers ?? []).length > 0 && (
          <ul className="mt-4 divide-y divide-ink-100 rounded-xl ring-1 ring-ink-100">
            {(session.totals.providers ?? []).map((p) => (
              <li key={p.provider} className="flex items-center justify-between gap-3 px-4 py-2.5 text-sm">
                <span className="text-ink-700">
                  {p.provider === "cash" ? t("sale.cash") : (PROVIDER_LABEL[p.provider] ?? p.provider)} <span className="text-ink-400">· {t("report.ordersCount", { count: p.count })}</span>
                </span>
                <span className="font-semibold tabular-nums text-ink-900">{fc(p.amount)}</span>
              </li>
            ))}
          </ul>
        )}
        {pending > 0 && <p className="mt-4 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-800 ring-1 ring-amber-200">{t("closing.pending", { count: pending })}</p>}
      </section>

      <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-ink-100">
        <h2 className="flex items-center gap-2 font-display text-base font-extrabold text-ink-900">
          <ClipboardCheck className="size-5 text-brand-600" aria-hidden />
          {t("closing.count")}
        </h2>
        <dl className="mt-3 space-y-1.5 text-sm">
          <div className="flex justify-between gap-3">
            <dt className="text-ink-600">{t("event.float")}</dt>
            <dd className="tabular-nums text-ink-900">{fc(session.opening_float)}</dd>
          </div>
          <div className="flex justify-between gap-3">
            <dt className="text-ink-600">{t("stats.cash")}</dt>
            <dd className="tabular-nums text-ink-900">+ {fc(session.totals.cash)}</dd>
          </div>
          <div className="flex justify-between gap-3 border-t border-ink-100 pt-1.5 font-semibold">
            <dt className="text-ink-800">{t("report.expected")}</dt>
            <dd className="tabular-nums text-ink-900">{fc(expected)}</dd>
          </div>
        </dl>
        <label className="mt-4 block">
          <span className="mb-1 block text-sm font-semibold text-ink-800">{t("closing.counted")}</span>
          <div className="relative">
            <input inputMode="numeric" value={counted} onChange={(e) => setCounted(e.target.value.replace(/[^\d\s]/g, ""))} placeholder={String(expected)} className={cn(FIELD, "pr-16 text-lg font-semibold tabular-nums")} />
            <span className="pointer-events-none absolute inset-y-0 right-3.5 grid place-items-center text-sm font-semibold text-ink-500">FCFA</span>
          </div>
        </label>
        {diff !== null && (
          <p className={cn("mt-2 rounded-lg px-3 py-2 text-sm font-semibold", diff === 0 ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-800")}>
            {diff === 0 ? t("report.balanced") : t(diff > 0 ? "report.over" : "report.short", { amount: fc(Math.abs(diff)) })}
          </p>
        )}
        <label className="mt-3 block">
          <span className="mb-1 block text-sm font-semibold text-ink-800">{t("closing.note")}</span>
          <textarea value={note} onChange={(e) => setNote(e.target.value)} maxLength={500} rows={3} placeholder={t("closing.notePlaceholder")} className={cn(FIELD, "h-auto py-2.5")} />
        </label>
        {error && <p role="alert" className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
        {!confirm ? (
          <button type="button" disabled={counted.trim() === ""} onClick={() => setConfirm(true)} className="mt-4 inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-brand-600 text-sm font-bold text-white hover:bg-brand-700 disabled:cursor-not-allowed disabled:bg-ink-200 disabled:text-ink-500">
            <ClipboardCheck className="size-5" aria-hidden />
            {t("closing.go")}
          </button>
        ) : (
          <div className="mt-4 rounded-xl bg-brand-50 p-3 ring-1 ring-brand-200">
            <p className="text-sm text-brand-900">{t("closing.confirm")}</p>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <button type="button" onClick={() => setConfirm(false)} disabled={busy} className="h-11 rounded-xl bg-white text-sm font-semibold text-ink-700 ring-1 ring-ink-200 hover:bg-ink-50">
                {t("closing.cancel")}
              </button>
              <button type="button" onClick={close} disabled={busy} className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-brand-600 text-sm font-bold text-white hover:bg-brand-700">
                {busy && <Loader2 className="size-4 animate-spin" aria-hidden />}
                {t("closing.yes")}
              </button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}

function ReportView({ report, onDone }: { report: PosReport; onDone: () => void }) {
  const t = useTranslations("dashboard.pos");
  const locale = useLocale();
  const [printError, setPrintError] = useState(false);
  const fc = (n: number) => formatFcfa(n, locale);
  const dt = (iso: string | null) => (iso ? `${dateTime(iso, locale).date} · ${dateTime(iso, locale).time}` : "—");
  const d = report.difference;

  async function print(format: "thermal" | "a4") {
    setPrintError(false);
    if (!(await openPdf(`/pos/sessions/${report.session}/report.pdf?format=${format}`, locale))) setPrintError(true);
  }

  return (
    <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-ink-100 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-center gap-3">
          <span className="grid size-12 shrink-0 place-items-center rounded-full bg-emerald-100 text-emerald-600">
            <CheckCircle2 className="size-7" aria-hidden />
          </span>
          <div>
            <h2 className="font-display text-xl font-extrabold text-ink-900">{t("report.title", { id: report.session })}</h2>
            <p className="text-sm text-ink-500">
              {report.event} · {report.staff}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => print("a4")} className="inline-flex h-10 items-center gap-2 rounded-xl px-4 text-sm font-semibold text-brand-700 ring-1 ring-brand-300 hover:bg-brand-50">
            {t("report.printA4")}
          </button>
          <button type="button" onClick={() => print("thermal")} className="inline-flex h-10 items-center gap-2 rounded-xl bg-brand-600 px-4 text-sm font-bold text-white hover:bg-brand-700">
            <Printer className="size-4" aria-hidden />
            {t("report.print")}
          </button>
        </div>
      </div>
      {printError && <p className="mt-3 text-sm text-red-600">{t("printError")}</p>}

      <dl className="mt-5 grid gap-x-8 gap-y-1.5 text-sm sm:grid-cols-2">
        <div className="flex justify-between gap-3">
          <dt className="text-ink-500">{t("report.opened")}</dt>
          <dd className="text-right text-ink-900">{dt(report.opened_at)}</dd>
        </div>
        <div className="flex justify-between gap-3">
          <dt className="text-ink-500">{t("report.closed")}</dt>
          <dd className="text-right text-ink-900">{dt(report.closed_at)}</dd>
        </div>
        <div className="flex justify-between gap-3">
          <dt className="text-ink-500">{t("report.orders")}</dt>
          <dd className="tabular-nums text-ink-900">{report.orders}</dd>
        </div>
        <div className="flex justify-between gap-3">
          <dt className="text-ink-500">{t("report.tickets")}</dt>
          <dd className="tabular-nums text-ink-900">{report.tickets}</dd>
        </div>
        <div className="flex justify-between gap-3">
          <dt className="text-ink-500">{t("report.cancelled")}</dt>
          <dd className="tabular-nums text-ink-900">{report.cancelled}</dd>
        </div>
        <div className="flex justify-between gap-3">
          <dt className="font-semibold text-ink-800">{t("report.total")}</dt>
          <dd className="font-semibold tabular-nums text-ink-900">{fc(report.total)}</dd>
        </div>
      </dl>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <div className="rounded-xl bg-ink-50 p-4">
          <h3 className="text-sm font-bold text-ink-900">{t("report.cashBox")}</h3>
          <dl className="mt-2 space-y-1.5 text-sm">
            <div className="flex justify-between gap-3">
              <dt className="text-ink-600">{t("event.float")}</dt>
              <dd className="tabular-nums">{fc(report.opening_float)}</dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-ink-600">{t("stats.cash")}</dt>
              <dd className="tabular-nums">+ {fc(report.cash)}</dd>
            </div>
            <div className="flex justify-between gap-3 border-t border-ink-200 pt-1.5">
              <dt className="text-ink-800">{t("report.expected")}</dt>
              <dd className="font-semibold tabular-nums">{fc(report.expected_cash)}</dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-ink-800">{t("report.counted")}</dt>
              <dd className="font-semibold tabular-nums">{report.counted_cash !== null ? fc(report.counted_cash) : "—"}</dd>
            </div>
          </dl>
          {d !== null && (
            <p className={cn("mt-3 rounded-lg px-3 py-2 text-sm font-bold", d === 0 ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-900")}>
              {d === 0 ? t("report.balanced") : t(d > 0 ? "report.over" : "report.short", { amount: fc(Math.abs(d)) })}
            </p>
          )}
          {report.note && <p className="mt-3 text-sm italic text-ink-600">“{report.note}”</p>}
        </div>
        <div>
          <h3 className="mb-2 text-sm font-bold text-ink-900">{t("report.byMethod")}</h3>
          {report.providers.length === 0 ? (
            <p className="text-sm text-ink-500">—</p>
          ) : (
            <ul className="divide-y divide-ink-100 rounded-xl ring-1 ring-ink-100">
              {report.providers.map((p) => (
                <li key={p.provider} className="flex justify-between gap-3 px-3 py-2 text-sm">
                  <span className="text-ink-700">
                    {p.provider === "cash" ? t("sale.cash") : (PROVIDER_LABEL[p.provider] ?? p.provider)} <span className="text-ink-400">({p.count})</span>
                  </span>
                  <span className="whitespace-nowrap font-semibold tabular-nums">{fc(p.amount)}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
        <div>
          <h3 className="mb-2 text-sm font-bold text-ink-900">{t("report.byCategory")}</h3>
          {report.categories.length === 0 ? (
            <p className="text-sm text-ink-500">—</p>
          ) : (
            <ul className="divide-y divide-ink-100 rounded-xl ring-1 ring-ink-100">
              {report.categories.map((c) => (
                <li key={c.name} className="flex justify-between gap-3 px-3 py-2 text-sm">
                  <span className="text-ink-700">
                    {c.name} <span className="text-ink-400">× {c.tickets}</span>
                  </span>
                  <span className="whitespace-nowrap font-semibold tabular-nums">{fc(c.amount)}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
      <button type="button" onClick={onDone} className="mt-6 text-sm font-semibold text-brand-700 hover:underline">
        {t("report.hide")}
      </button>
    </section>
  );
}

function SessionHistory({ sessions, onShow }: { sessions: PosSession[]; onShow: (id: number) => void }) {
  const t = useTranslations("dashboard.pos");
  const locale = useLocale();
  const closed = sessions.filter((s) => s.closed_at);
  return (
    <section className="overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-ink-100">
      <h2 className="flex items-center gap-2 border-b border-ink-100 px-5 py-4 font-display text-base font-extrabold text-ink-900">
        <History className="size-5 text-brand-600" aria-hidden />
        {t("history.title")}
      </h2>
      {closed.length === 0 ? (
        <p className="px-5 py-8 text-center text-sm text-ink-500">{t("history.empty")}</p>
      ) : (
        <ul className="divide-y divide-ink-100">
          {closed.map((s) => {
            const o = s.opened_at ? dateTime(s.opened_at, locale) : null;
            const c = s.closed_at ? dateTime(s.closed_at, locale) : null;
            return (
              <li key={s.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-5 py-3.5">
                <div className="min-w-[12rem] flex-1">
                  <p className="font-semibold text-ink-900">{s.event.title}</p>
                  <p className="text-xs text-ink-500">
                    #{s.id} · {o ? `${o.date} ${o.time}` : "—"} → {c ? c.time : "—"}
                  </p>
                </div>
                <div className="text-sm">
                  <p className="font-semibold tabular-nums text-ink-900">{formatFcfa(s.totals.total, locale)}</p>
                  <p className="text-xs text-ink-500">{t("history.tickets", { count: s.totals.tickets })}</p>
                </div>
                <button type="button" onClick={() => onShow(s.id)} className="inline-flex h-9 items-center gap-1.5 rounded-lg px-3 text-xs font-semibold text-brand-700 ring-1 ring-brand-300 hover:bg-brand-50">
                  <Receipt className="size-3.5" aria-hidden />
                  {t("history.report")}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
