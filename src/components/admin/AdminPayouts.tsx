"use client";

import { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { Banknote, Check, CheckCircle2, Clock3, Copy, Loader2, Search, ShieldCheck, Wallet, X, XCircle } from "lucide-react";
import { api } from "@/lib/api";
import { cn } from "@/lib/cn";
import { formatFcfa } from "@/lib/format";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { Dialog, FIELD, Pagination, Stat, Tips, dateTime } from "@/components/dashboard/list-ui";
import type { ListMeta } from "@/components/dashboard/list-ui";
import { AdminHero, Pill } from "./admin-ui";

type Payout = {
  id: number;
  reference: string;
  organizer: { id: number; name: string | null };
  amount: number;
  method: string;
  account: string;
  account_name: string | null;
  status: "requested" | "approved" | "paid" | "rejected" | "cancelled";
  note: string | null;
  admin_note: string | null;
  transaction_ref: string | null;
  balance: number;
  approved_by: string | null;
  requested_at: string;
  approved_at: string | null;
  paid_at: string | null;
};
type Stats = { requested: { count: number; amount: number }; approved: { count: number; amount: number }; paid: { count: number; amount: number }; paid_month: number };

const TABS = ["requested", "approved", "paid", "rejected", "all"] as const;

/** N1: payouts approval. */
export function AdminPayouts() {
  return (
    <DashboardShell role="super_admin">
      <Body />
    </DashboardShell>
  );
}

function Body() {
  const t = useTranslations("dashboard.admin.payouts");
  const tm = useTranslations("dashboard.payouts.methods");
  const td = useTranslations("dashboard");
  const locale = useLocale();
  const params = useSearchParams();
  const initial = params.get("status");
  const [tab, setTab] = useState<(typeof TABS)[number]>(TABS.includes(initial as never) ? (initial as (typeof TABS)[number]) : "requested");
  const [q, setQ] = useState("");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [rows, setRows] = useState<Payout[] | null>(null);
  const [meta, setMeta] = useState<ListMeta | null>(null);
  const [stats, setStats] = useState<Stats | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [action, setAction] = useState<{ kind: "approve" | "pay" | "reject"; p: Payout } | null>(null);

  const load = useCallback(async () => {
    const qs = new URLSearchParams({ page: String(page) });
    if (tab !== "all") qs.set("status", tab);
    if (query) qs.set("q", query);
    try {
      const r = await api<{ data: Payout[]; meta: ListMeta; stats: Stats }>(`/admin/payouts?${qs}`, { locale });
      setRows(r.data);
      setMeta(r.meta);
      setStats(r.stats);
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : td("retry"));
    }
  }, [page, tab, query, locale, td]);

  useEffect(() => {
    load();
  }, [load]);
  useEffect(() => {
    const id = window.setTimeout(() => {
      setQuery(q.trim());
      setPage(1);
    }, 350);
    return () => window.clearTimeout(id);
  }, [q]);

  const fc = (n: number) => formatFcfa(n, locale);

  return (
    <div className="space-y-6">
      <AdminHero a={t("titleA")} b={t("titleB")} sub={t("sub")} />

      <div className="grid gap-3 sm:grid-cols-2 sm:gap-4 xl:grid-cols-4">
        <Stat icon={Clock3} tone="amber" value={stats ? fc(stats.requested.amount) : "—"} label={t("stats.requested", { count: stats?.requested.count ?? 0 })} />
        <Stat icon={ShieldCheck} tone="brand" value={stats ? fc(stats.approved.amount) : "—"} label={t("stats.approved", { count: stats?.approved.count ?? 0 })} />
        <Stat icon={Banknote} tone="emerald" value={stats ? fc(stats.paid_month) : "—"} label={t("stats.month")} />
        <Stat icon={Wallet} tone="emerald" value={stats ? fc(stats.paid.amount) : "—"} label={t("stats.paid", { count: stats?.paid.count ?? 0 })} />
      </div>

      {notice && (
        <p role="status" className="flex items-center justify-between gap-3 rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-800 ring-1 ring-emerald-200">
          {notice}
          <button type="button" onClick={() => setNotice(null)} aria-label={t("close")}>
            <X className="size-4" aria-hidden />
          </button>
        </p>
      )}

      <section className="overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-ink-100">
        <div className="flex flex-col gap-3 border-b border-ink-100 p-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="-mx-1 flex gap-1 overflow-x-auto px-1" role="tablist">
            {TABS.map((k) => (
              <button key={k} type="button" role="tab" aria-selected={tab === k} onClick={() => (setTab(k), setPage(1))} className={cn("h-9 shrink-0 rounded-lg px-3 text-sm font-semibold", tab === k ? "bg-brand-600 text-white" : "text-ink-600 hover:bg-ink-50")}>
                {t(`tabs.${k}`)}
                {k === "requested" && stats && stats.requested.count > 0 && <span className={cn("ml-1.5 rounded-full px-1.5 text-xs", tab === k ? "bg-white/20" : "bg-amber-100 text-amber-800")}>{stats.requested.count}</span>}
              </button>
            ))}
          </div>
          <label className="relative block lg:w-80">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-ink-400" aria-hidden />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("search")} aria-label={t("search")} className={cn(FIELD, "pl-10")} />
          </label>
        </div>

        {error && <p className="px-5 py-4 text-sm text-red-600">{error}</p>}
        {!rows ? (
          <div className="grid h-40 place-items-center">
            <Loader2 className="size-6 animate-spin text-brand-500" aria-hidden />
          </div>
        ) : rows.length === 0 ? (
          <p className="px-5 py-12 text-center text-sm text-ink-500">{t(`empty.${tab}`)}</p>
        ) : (
          <ul className="divide-y divide-ink-100">
            {rows.map((p) => (
              <li key={p.id} className="flex flex-wrap items-center gap-x-5 gap-y-3 px-5 py-4">
                <div className="min-w-[13rem] flex-1">
                  <p className="font-semibold text-ink-900">{p.organizer.name}</p>
                  <p className="text-xs text-ink-500">
                    {p.reference} · {t("requestedOn", { date: dateTime(p.requested_at, locale).date })}
                  </p>
                  {p.note && <p className="mt-1 text-xs italic text-ink-600">“{p.note}”</p>}
                </div>
                <div className="min-w-[11rem] text-sm">
                  <p className="font-medium text-ink-800">{tm(p.method)}</p>
                  <p className="text-xs text-ink-600">
                    {p.account}
                    {p.account_name ? ` · ${p.account_name}` : ""}
                  </p>
                </div>
                <div className="w-36 text-right">
                  <p className="whitespace-nowrap font-display text-lg font-extrabold tabular-nums text-ink-900">{fc(p.amount)}</p>
                  {(p.status === "requested" || p.status === "approved") && (
                    <p className={cn("whitespace-nowrap text-xs tabular-nums", p.amount > p.balance ? "font-semibold text-red-600" : "text-ink-500")}>{t("balance", { amount: fc(p.balance) })}</p>
                  )}
                </div>
                <div className="flex w-full flex-wrap items-center justify-end gap-2 sm:w-auto sm:min-w-[15rem]">
                  {p.status === "requested" && (
                    <>
                      <ActBtn tone="red" onClick={() => setAction({ kind: "reject", p })}>
                        <XCircle className="size-4" aria-hidden />
                        {t("act.reject")}
                      </ActBtn>
                      <ActBtn tone="brand" onClick={() => setAction({ kind: "approve", p })}>
                        <Check className="size-4" aria-hidden />
                        {t("act.approve")}
                      </ActBtn>
                    </>
                  )}
                  {p.status === "approved" && (
                    <>
                      <ActBtn tone="red" onClick={() => setAction({ kind: "reject", p })}>
                        <XCircle className="size-4" aria-hidden />
                        {t("act.reject")}
                      </ActBtn>
                      <ActBtn tone="emerald" onClick={() => setAction({ kind: "pay", p })}>
                        <Banknote className="size-4" aria-hidden />
                        {t("act.pay")}
                      </ActBtn>
                    </>
                  )}
                  {p.status !== "requested" && p.status !== "approved" && (
                    <div className="text-right">
                      <Pill status={p.status}>{t(`status.${p.status}`)}</Pill>
                      <p className="mt-1 text-xs text-ink-500">
                        {p.status === "paid" && p.paid_at ? `${dateTime(p.paid_at, locale).date} · ${p.transaction_ref ?? ""}` : p.status === "rejected" && p.admin_note ? `“${p.admin_note}”` : ""}
                      </p>
                    </div>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
        {meta && meta.total > 0 && <Pagination meta={meta} page={page} setPage={setPage} showing={t("showing", { from: meta.from ?? 0, to: meta.to ?? 0, total: meta.total })} />}
      </section>

      <Tips title={t("tips.title")} tips={[t("tips.a"), t("tips.b"), t("tips.c")]} />

      {action && (
        <ActionDialog
          kind={action.kind}
          p={action.p}
          onClose={() => setAction(null)}
          onDone={(msg) => {
            setAction(null);
            setNotice(msg);
            load();
          }}
        />
      )}
    </div>
  );
}

function ActBtn({ tone, onClick, children }: { tone: "red" | "brand" | "emerald"; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "inline-flex h-10 items-center gap-1.5 rounded-xl px-4 text-sm font-semibold",
        tone === "red" && "text-red-700 ring-1 ring-red-200 hover:bg-red-50",
        tone === "brand" && "bg-brand-600 text-white hover:bg-brand-700",
        tone === "emerald" && "bg-emerald-600 text-white hover:bg-emerald-700",
      )}
    >
      {children}
    </button>
  );
}

function ActionDialog({ kind, p, onClose, onDone }: { kind: "approve" | "pay" | "reject"; p: Payout; onClose: () => void; onDone: (msg: string) => void }) {
  const t = useTranslations("dashboard.admin.payouts");
  const tm = useTranslations("dashboard.payouts.methods");
  const locale = useLocale();
  const [ref, setRef] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const fc = (n: number) => formatFcfa(n, locale);

  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [onClose]);

  async function submit() {
    setBusy(true);
    setError(null);
    try {
      const body = kind === "pay" ? { transaction_ref: ref, note: note || null } : kind === "reject" ? { note } : {};
      const r = await api<{ message: string }>(`/admin/payouts/${p.id}/${kind}`, { method: "POST", locale, body });
      onDone(r.message);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Error");
      setBusy(false);
    }
  }

  const disabled = busy || (kind === "pay" && !ref.trim()) || (kind === "reject" && !note.trim());

  return (
    <Dialog labelledBy="payout-act" onClose={onClose}>
      <div className="p-5 sm:p-7">
        <div className="flex items-start justify-between gap-3">
          <h2 id="payout-act" className="font-display text-xl font-extrabold text-ink-900">
            {t(`dialog.${kind}.title`)}
          </h2>
          <button type="button" onClick={onClose} aria-label={t("close")} className="grid size-9 place-items-center rounded-full text-ink-500 hover:bg-ink-100">
            <X className="size-5" aria-hidden />
          </button>
        </div>
        <p className="mt-1 text-sm text-ink-600">{t(`dialog.${kind}.text`)}</p>

        <dl className="mt-4 space-y-1.5 rounded-xl bg-ink-50 p-4 text-sm">
          <Line label={t("dialog.organizer")} value={p.organizer.name ?? "—"} />
          <Line label={t("dialog.amount")} value={fc(p.amount)} strong />
          <Line label={t("dialog.method")} value={tm(p.method)} />
          <div className="flex justify-between gap-3">
            <dt className="text-ink-500">{t("dialog.account")}</dt>
            <dd className="flex items-center gap-2 text-right font-medium text-ink-900">
              <span className="tabular-nums">{p.account}</span>
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard?.writeText(p.account);
                  setCopied(true);
                  window.setTimeout(() => setCopied(false), 1500);
                }}
                aria-label={t("dialog.copy")}
                className="grid size-7 place-items-center rounded-lg text-ink-500 hover:bg-white"
              >
                {copied ? <CheckCircle2 className="size-4 text-emerald-600" aria-hidden /> : <Copy className="size-4" aria-hidden />}
              </button>
            </dd>
          </div>
          {p.account_name && <Line label={t("dialog.holder")} value={p.account_name} />}
          <Line label={t("dialog.balance")} value={fc(p.balance)} />
        </dl>
        {p.amount > p.balance && kind !== "reject" && <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{t("dialog.overBalance")}</p>}

        {kind === "pay" && (
          <>
            <label className="mt-4 block">
              <span className="mb-1 block text-sm font-semibold text-ink-800">{t("dialog.ref")}</span>
              <input value={ref} onChange={(e) => setRef(e.target.value)} maxLength={100} placeholder={t("dialog.refPlaceholder")} className={FIELD} autoFocus />
            </label>
            <label className="mt-3 block">
              <span className="mb-1 block text-sm font-semibold text-ink-800">{t("dialog.note")}</span>
              <input value={note} onChange={(e) => setNote(e.target.value)} maxLength={500} className={FIELD} />
            </label>
          </>
        )}
        {kind === "reject" && (
          <label className="mt-4 block">
            <span className="mb-1 block text-sm font-semibold text-ink-800">{t("dialog.reason")}</span>
            <textarea value={note} onChange={(e) => setNote(e.target.value)} rows={3} maxLength={500} placeholder={t("dialog.reasonPlaceholder")} className={cn(FIELD, "h-auto py-2.5")} autoFocus />
          </label>
        )}
        {error && <p role="alert" className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}

        <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button type="button" onClick={onClose} className="h-11 rounded-xl px-5 text-sm font-semibold text-ink-700 ring-1 ring-ink-200 hover:bg-ink-50">
            {t("cancel")}
          </button>
          <button
            type="button"
            disabled={disabled}
            onClick={submit}
            className={cn(
              "inline-flex h-11 items-center justify-center gap-2 rounded-xl px-6 text-sm font-bold text-white disabled:opacity-50",
              kind === "reject" ? "bg-red-600 hover:bg-red-700" : kind === "pay" ? "bg-emerald-600 hover:bg-emerald-700" : "bg-brand-600 hover:bg-brand-700",
            )}
          >
            {busy && <Loader2 className="size-4 animate-spin" aria-hidden />}
            {t(`dialog.${kind}.go`)}
          </button>
        </div>
      </div>
    </Dialog>
  );
}

function Line({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <div className="flex justify-between gap-3">
      <dt className="text-ink-500">{label}</dt>
      <dd className={cn("text-right tabular-nums text-ink-900", strong ? "font-display text-base font-extrabold" : "font-medium")}>{value}</dd>
    </div>
  );
}
