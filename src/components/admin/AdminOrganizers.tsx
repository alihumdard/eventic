"use client";

import { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { BadgeCheck, Ban, Building2, CalendarDays, History, Loader2, Mail, MapPin, Phone, RotateCcw, Search, UserRound, Wallet, X } from "lucide-react";
import { api } from "@/lib/api";
import { cn } from "@/lib/cn";
import { formatFcfa } from "@/lib/format";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { Dialog, FIELD, Pagination, dateTime, initials } from "@/components/dashboard/list-ui";
import type { ListMeta } from "@/components/dashboard/list-ui";
import { AdminHero, Pill } from "./admin-ui";

type Status = "pending" | "verified" | "suspended";
type Row = {
  id: number;
  name: string;
  slug: string;
  logo_url: string | null;
  email: string | null;
  phone: string | null;
  city: string | null;
  contact: string | null;
  status: Status;
  status_note: string | null;
  commission_rate: number | null;
  effective_rate: number;
  events: number;
  published: number;
  gross: number;
  commission: number;
  verified_at: string | null;
  created_at: string;
};
type Detail = Row & {
  description: string | null;
  orders: number;
  balance: number;
  paid_out: number;
  payout: { method: string | null; account: string | null; account_name: string | null };
  recent_events: { id: number; title: string; status: string; starts_at: string | null; slug: string }[];
  history: { action: string; by: string | null; note: string | null; at: string }[];
};

const TABS = ["all", "pending", "verified", "suspended"] as const;

/** N1: organizers and approval. */
export function AdminOrganizers() {
  return (
    <DashboardShell role="super_admin">
      <Body />
    </DashboardShell>
  );
}

function Body() {
  const t = useTranslations("dashboard.admin.organizers");
  const td = useTranslations("dashboard");
  const locale = useLocale();
  const params = useSearchParams();
  const initial = params.get("status");
  const [tab, setTab] = useState<(typeof TABS)[number]>(TABS.includes(initial as never) ? (initial as (typeof TABS)[number]) : "all");
  const [q, setQ] = useState("");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [rows, setRows] = useState<Row[] | null>(null);
  const [meta, setMeta] = useState<ListMeta | null>(null);
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [platformRate, setPlatformRate] = useState(3);
  const [error, setError] = useState<string | null>(null);
  const [open, setOpen] = useState<number | null>(null);

  const load = useCallback(async () => {
    const qs = new URLSearchParams({ page: String(page) });
    if (tab !== "all") qs.set("status", tab);
    if (query) qs.set("q", query);
    try {
      const r = await api<{ data: Row[]; meta: ListMeta; counts: Record<string, number>; platform_rate: number }>(`/admin/organizers?${qs}`, { locale });
      setRows(r.data);
      setMeta(r.meta);
      setCounts(r.counts);
      setPlatformRate(r.platform_rate);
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
  const rate = (n: number) => `${n.toLocaleString(locale === "en" ? "en-US" : "fr-FR")} %`;

  return (
    <div className="space-y-6">
      <AdminHero a={t("titleA")} b={t("titleB")} sub={t("sub")} />

      {counts.pending > 0 && (
        <button type="button" onClick={() => (setTab("pending"), setPage(1))} className="flex w-full items-center gap-3 rounded-xl bg-amber-50 px-4 py-3 text-left text-sm text-amber-900 ring-1 ring-amber-200 hover:bg-amber-100">
          <BadgeCheck className="size-5 shrink-0 text-amber-600" aria-hidden />
          {t("pendingBanner", { count: counts.pending })}
        </button>
      )}

      <section className="overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-ink-100">
        <div className="flex flex-col gap-3 border-b border-ink-100 p-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="-mx-1 flex gap-1 overflow-x-auto px-1" role="tablist">
            {TABS.map((k) => (
              <button
                key={k}
                type="button"
                role="tab"
                aria-selected={tab === k}
                onClick={() => (setTab(k), setPage(1))}
                className={cn("inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg px-3 text-sm font-semibold", tab === k ? "bg-brand-600 text-white" : "text-ink-600 hover:bg-ink-50")}
              >
                {t(`tabs.${k}`)}
                <span className={cn("rounded-full px-1.5 text-xs tabular-nums", tab === k ? "bg-white/20" : "bg-ink-100 text-ink-600")}>{counts[k] ?? 0}</span>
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
          <p className="px-5 py-12 text-center text-sm text-ink-500">{t("empty")}</p>
        ) : (
          <ul className="divide-y divide-ink-100">
            {rows.map((o) => (
              <li key={o.id}>
                <button type="button" onClick={() => setOpen(o.id)} className="flex w-full flex-wrap items-center gap-x-5 gap-y-3 px-5 py-4 text-left hover:bg-brand-50/40">
                  <div className="flex min-w-[14rem] flex-1 items-center gap-3">
                    <Logo o={o} />
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-ink-900">{o.name}</p>
                      <p className="truncate text-xs text-ink-500">
                        {[o.contact, o.email].filter(Boolean).join(" · ")}
                      </p>
                    </div>
                  </div>
                  <div className="grid grid-cols-3 gap-5 text-sm sm:w-auto">
                    <div>
                      <p className="text-xs text-ink-500">{t("cols.events")}</p>
                      <p className="font-semibold tabular-nums text-ink-900">
                        {o.published}/{o.events}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-ink-500">{t("cols.sales")}</p>
                      <p className="whitespace-nowrap font-semibold tabular-nums text-ink-900">{fc(o.gross)}</p>
                    </div>
                    <div>
                      <p className="text-xs text-ink-500">{t("cols.rate")}</p>
                      <p className={cn("font-semibold tabular-nums", o.commission_rate !== null ? "text-brand-700" : "text-ink-900")}>{rate(o.effective_rate)}</p>
                    </div>
                  </div>
                  <div className="flex w-28 flex-col items-start gap-1 sm:items-end">
                    <Pill status={o.status}>{t(`status.${o.status}`)}</Pill>
                    <span className="text-xs text-ink-500">{dateTime(o.created_at, locale).date}</span>
                  </div>
                </button>
              </li>
            ))}
          </ul>
        )}
        {meta && meta.total > 0 && <Pagination meta={meta} page={page} setPage={setPage} showing={t("showing", { from: meta.from ?? 0, to: meta.to ?? 0, total: meta.total })} />}
      </section>

      {open !== null && <DetailDialog id={open} platformRate={platformRate} onClose={() => setOpen(null)} onChanged={load} />}
    </div>
  );
}

function Logo({ o, big }: { o: Pick<Row, "name" | "logo_url">; big?: boolean }) {
  return o.logo_url ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={o.logo_url} alt="" className={cn("shrink-0 rounded-xl object-cover ring-1 ring-ink-100", big ? "size-16" : "size-11")} />
  ) : (
    <span className={cn("grid shrink-0 place-items-center rounded-xl bg-brand-100 font-bold text-brand-700", big ? "size-16 text-xl" : "size-11 text-sm")}>{initials(o.name)}</span>
  );
}

function DetailDialog({ id, platformRate, onClose, onChanged }: { id: number; platformRate: number; onClose: () => void; onChanged: () => void }) {
  const t = useTranslations("dashboard.admin.organizers");
  const tm = useTranslations("dashboard.payouts.methods");
  const locale = useLocale();
  const [d, setD] = useState<Detail | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [suspending, setSuspending] = useState(false);
  const [note, setNote] = useState("");
  const [rateInput, setRateInput] = useState("");

  useEffect(() => {
    api<{ data: Detail }>(`/admin/organizers/${id}`, { locale })
      .then((r) => {
        setD(r.data);
        setRateInput(r.data.commission_rate !== null ? String(r.data.commission_rate) : "");
      })
      .catch((e) => setError(e instanceof Error ? e.message : "Error"));
  }, [id, locale]);

  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [onClose]);

  async function save(body: Record<string, unknown>) {
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const r = await api<{ data: Detail; message: string }>(`/admin/organizers/${id}`, { method: "PATCH", locale, body });
      setD(r.data);
      setNotice(r.message);
      setSuspending(false);
      setNote("");
      onChanged();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Error");
    } finally {
      setBusy(false);
    }
  }

  const fc = (n: number) => formatFcfa(n, locale);
  const rateNum = rateInput.trim() === "" ? null : Number(rateInput.replace(",", "."));

  return (
    <Dialog labelledBy="org-title" onClose={onClose}>
      <div className="p-5 sm:p-7">
        {!d ? (
          <div className="grid h-48 place-items-center">{error ? <p className="text-sm text-red-600">{error}</p> : <Loader2 className="size-6 animate-spin text-brand-500" aria-hidden />}</div>
        ) : (
          <>
            <div className="flex items-start gap-4">
              <Logo o={d} big />
              <div className="min-w-0 flex-1">
                <h2 id="org-title" className="font-display text-xl font-extrabold text-ink-900">
                  {d.name}
                </h2>
                <div className="mt-1 flex flex-wrap items-center gap-2">
                  <Pill status={d.status}>{t(`status.${d.status}`)}</Pill>
                  <span className="text-xs text-ink-500">{t("since", { date: dateTime(d.created_at, locale).date })}</span>
                </div>
              </div>
              <button type="button" onClick={onClose} aria-label={t("close")} className="grid size-9 shrink-0 place-items-center rounded-full text-ink-500 hover:bg-ink-100">
                <X className="size-5" aria-hidden />
              </button>
            </div>

            {d.status === "suspended" && d.status_note && <p className="mt-4 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-800 ring-1 ring-red-200">{t("suspendedFor", { note: d.status_note })}</p>}
            {notice && <p className="mt-4 rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-800 ring-1 ring-emerald-200">{notice}</p>}
            {error && <p className="mt-4 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}

            <dl className="mt-5 grid gap-2 text-sm sm:grid-cols-2">
              <Info icon={UserRound} value={d.contact ?? "—"} />
              <Info icon={Mail} value={d.email ?? "—"} />
              <Info icon={Phone} value={d.phone ?? "—"} />
              <Info icon={MapPin} value={d.city ?? "—"} />
            </dl>
            {d.description && <p className="mt-3 whitespace-pre-line text-sm text-ink-600">{d.description}</p>}

            <div className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-4">
              <Figure label={t("fig.sales")} value={fc(d.gross)} />
              <Figure label={t("fig.commission")} value={fc(d.commission)} />
              <Figure label={t("fig.balance")} value={fc(d.balance)} />
              <Figure label={t("fig.paidOut")} value={fc(d.paid_out)} />
            </div>

            <div className="mt-5 rounded-xl bg-ink-50 p-4 text-sm">
              <p className="flex items-center gap-2 font-semibold text-ink-900">
                <Wallet className="size-4 text-brand-600" aria-hidden />
                {t("payoutAccount")}
              </p>
              <p className="mt-1 text-ink-700">{d.payout.method ? `${tm(d.payout.method)} · ${d.payout.account ?? ""} · ${d.payout.account_name ?? ""}` : t("noPayoutAccount")}</p>
            </div>

            {/* Commission */}
            <div className="mt-5">
              <p className="text-sm font-semibold text-ink-900">{t("rate.title")}</p>
              <p className="text-xs text-ink-500">{t("rate.hint", { rate: platformRate })}</p>
              <div className="mt-2 flex gap-2">
                <div className="relative w-36">
                  <input inputMode="decimal" value={rateInput} onChange={(e) => setRateInput(e.target.value.replace(/[^\d.,]/g, ""))} placeholder={String(platformRate)} className={cn(FIELD, "pr-9 tabular-nums")} aria-label={t("rate.title")} />
                  <span className="pointer-events-none absolute inset-y-0 right-3 grid place-items-center text-sm text-ink-500">%</span>
                </div>
                <button
                  type="button"
                  disabled={busy || (rateNum !== null && (Number.isNaN(rateNum) || rateNum < 0 || rateNum > 50)) || rateNum === d.commission_rate}
                  onClick={() => save({ commission_rate: rateNum })}
                  className="h-11 rounded-xl px-4 text-sm font-semibold text-brand-700 ring-1 ring-brand-300 hover:bg-brand-50 disabled:opacity-50"
                >
                  {t("rate.save")}
                </button>
                {d.commission_rate !== null && (
                  <button type="button" disabled={busy} onClick={() => (setRateInput(""), save({ commission_rate: null }))} className="h-11 rounded-xl px-3 text-sm font-semibold text-ink-600 hover:bg-ink-50">
                    {t("rate.reset")}
                  </button>
                )}
              </div>
              <p className="mt-1 text-xs text-ink-500">{t("rate.future")}</p>
            </div>

            {d.recent_events.length > 0 && (
              <div className="mt-5">
                <p className="mb-2 flex items-center gap-2 text-sm font-semibold text-ink-900">
                  <CalendarDays className="size-4 text-brand-600" aria-hidden />
                  {t("eventsTitle", { count: d.events })}
                </p>
                <ul className="divide-y divide-ink-100 rounded-xl ring-1 ring-ink-100">
                  {d.recent_events.map((e) => (
                    <li key={e.id} className="flex items-center justify-between gap-3 px-3 py-2 text-sm">
                      <span className="min-w-0 truncate text-ink-800">{e.title}</span>
                      <span className="shrink-0 text-xs text-ink-500">
                        {e.starts_at ? dateTime(e.starts_at, locale).date : "—"} · {t(`eventStatus.${e.status}`)}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {d.history.length > 0 && (
              <div className="mt-5">
                <p className="mb-2 flex items-center gap-2 text-sm font-semibold text-ink-900">
                  <History className="size-4 text-brand-600" aria-hidden />
                  {t("historyTitle")}
                </p>
                <ul className="space-y-1.5 text-xs text-ink-600">
                  {d.history.map((h, i) => (
                    <li key={i}>
                      <span className="tabular-nums text-ink-500">{dateTime(h.at, locale).date}</span> · {t(`actions.${h.action.replace("organizer.", "")}`)}
                      {h.by ? ` · ${h.by}` : ""}
                      {h.note ? ` · “${h.note}”` : ""}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Status actions */}
            {suspending ? (
              <div className="mt-6 rounded-xl bg-red-50 p-4 ring-1 ring-red-200">
                <label className="block">
                  <span className="mb-1 block text-sm font-semibold text-red-900">{t("suspend.reason")}</span>
                  <textarea value={note} onChange={(e) => setNote(e.target.value)} rows={2} maxLength={500} className={cn(FIELD, "h-auto py-2.5")} placeholder={t("suspend.placeholder")} />
                </label>
                <p className="mt-2 text-xs text-red-800">{t("suspend.effect")}</p>
                <div className="mt-3 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                  <button type="button" onClick={() => setSuspending(false)} className="h-11 rounded-xl bg-white px-5 text-sm font-semibold text-ink-700 ring-1 ring-ink-200">
                    {t("cancel")}
                  </button>
                  <button type="button" disabled={busy || !note.trim()} onClick={() => save({ status: "suspended", note })} className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-red-600 px-5 text-sm font-bold text-white hover:bg-red-700 disabled:opacity-50">
                    <Ban className="size-4" aria-hidden />
                    {t("suspend.confirm")}
                  </button>
                </div>
              </div>
            ) : (
              <div className="mt-6 flex flex-col-reverse gap-2 border-t border-ink-100 pt-5 sm:flex-row sm:justify-end">
                {d.status !== "suspended" && (
                  <button type="button" disabled={busy} onClick={() => setSuspending(true)} className="inline-flex h-11 items-center justify-center gap-2 rounded-xl px-5 text-sm font-semibold text-red-700 ring-1 ring-red-200 hover:bg-red-50">
                    <Ban className="size-4" aria-hidden />
                    {t("actionsBtn.suspend")}
                  </button>
                )}
                {d.status === "pending" && (
                  <button type="button" disabled={busy} onClick={() => save({ status: "verified" })} className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-6 text-sm font-bold text-white hover:bg-emerald-700">
                    {busy ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <BadgeCheck className="size-4" aria-hidden />}
                    {t("actionsBtn.verify")}
                  </button>
                )}
                {d.status === "suspended" && (
                  <button type="button" disabled={busy} onClick={() => save({ status: "verified" })} className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-brand-600 px-6 text-sm font-bold text-white hover:bg-brand-700">
                    {busy ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <RotateCcw className="size-4" aria-hidden />}
                    {t("actionsBtn.restore")}
                  </button>
                )}
              </div>
            )}
          </>
        )}
      </div>
    </Dialog>
  );
}

function Info({ icon: Icon, value }: { icon: typeof Building2; value: string }) {
  return (
    <div className="flex min-w-0 items-center gap-2 text-ink-700">
      <Icon className="size-4 shrink-0 text-ink-400" aria-hidden />
      <dd className="min-w-0 break-words">{value}</dd>
    </div>
  );
}

function Figure({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl bg-ink-50 px-3 py-2">
      <p className="text-xs text-ink-500">{label}</p>
      <p className="whitespace-nowrap text-sm font-semibold tabular-nums text-ink-900">{value}</p>
    </div>
  );
}
