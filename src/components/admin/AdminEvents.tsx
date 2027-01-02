"use client";

import { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { Building2, CalendarDays, CalendarX2, CheckCircle2, ExternalLink, Loader2, MapPin, Search, Undo2, X } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { ApiError, api } from "@/lib/api";
import { cn } from "@/lib/cn";
import { formatFcfa } from "@/lib/format";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { CancelEventDialog } from "@/components/dashboard/events/CancelEventDialog";
import { Dialog, FIELD, Pagination, dateTime } from "@/components/dashboard/list-ui";
import type { ListMeta } from "@/components/dashboard/list-ui";
import { AdminHero, Pill } from "./admin-ui";

type Row = {
  id: number;
  slug: string;
  title: string;
  category: string;
  status: "published" | "draft" | "ended" | "cancelled";
  visibility: string;
  starts_at: string | null;
  venue: string;
  poster_url: string | null;
  organizer: { id: number; name: string; status: string } | null;
  capacity: number;
  sold: number;
  gross: number;
  commission: number;
  checked_in: number;
  cancellable: boolean;
};
type Refund = {
  reference: string;
  buyer: string;
  phone: string | null;
  email: string | null;
  channel: "online" | "pos";
  provider: string | null;
  payer_phone: string | null;
  total: number;
  status: "due" | "refunded";
  transaction_ref: string | null;
  refunded_at: string | null;
};
type Detail = Row & {
  categories: { name: string; price: number; quota: number; sold: number }[];
  channels: { online: { orders: number; gross: number }; pos: { orders: number; gross: number } };
  organizer_contact: { email: string | null; phone: string | null };
  cancellation: { reason: string | null; at: string | null; by: string | null } | null;
  refunds: Refund[];
};

const TABS = ["all", "upcoming", "draft", "past", "cancelled"] as const;

/** N1: every organizer's events (section 4, "All"), with cancel and the refunds of cancelled events. */
export function AdminEvents() {
  return (
    <DashboardShell role="super_admin">
      <Body />
    </DashboardShell>
  );
}

function Body() {
  const t = useTranslations("dashboard.admin.events");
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
  const [refundsDue, setRefundsDue] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [open, setOpen] = useState<number | null>(null);

  const load = useCallback(async () => {
    const qs = new URLSearchParams({ page: String(page) });
    if (tab !== "all") qs.set("status", tab);
    if (query) qs.set("q", query);
    try {
      const r = await api<{ data: Row[]; meta: ListMeta; counts: Record<string, number>; refunds_due: number }>(`/admin/events?${qs}`, { locale });
      setRows(r.data);
      setMeta(r.meta);
      setCounts(r.counts);
      setRefundsDue(r.refunds_due);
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
  const nf = (n: number) => n.toLocaleString(locale === "en" ? "en-US" : "fr-FR");

  return (
    <div className="space-y-6">
      <AdminHero a={t("titleA")} b={t("titleB")} sub={t("sub")} />

      {refundsDue > 0 && (
        <button type="button" onClick={() => (setTab("cancelled"), setPage(1))} className="flex w-full items-center gap-3 rounded-xl bg-amber-50 px-4 py-3 text-left text-sm text-amber-900 ring-1 ring-amber-200 hover:bg-amber-100">
          <Undo2 className="size-5 shrink-0 text-amber-600" aria-hidden />
          {t("refundsBanner", { count: refundsDue })}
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
            {rows.map((e) => (
              <li key={e.id}>
                <button type="button" onClick={() => setOpen(e.id)} className="flex w-full flex-wrap items-center gap-x-5 gap-y-3 px-5 py-4 text-left hover:bg-brand-50/40">
                  <div className="flex min-w-[15rem] flex-1 items-center gap-3">
                    <Poster e={e} />
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-ink-900">{e.title}</p>
                      <p className="truncate text-xs text-ink-500">
                        {[e.organizer?.name, e.starts_at ? dateTime(e.starts_at, locale).date : null, e.venue].filter(Boolean).join(" · ")}
                      </p>
                    </div>
                  </div>
                  <div className="grid grid-cols-3 gap-5 text-sm">
                    <div>
                      <p className="text-xs text-ink-500">{t("cols.sold")}</p>
                      <p className="whitespace-nowrap font-semibold tabular-nums text-ink-900">
                        {nf(e.sold)}/{nf(e.capacity)}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-ink-500">{t("cols.sales")}</p>
                      <p className="whitespace-nowrap font-semibold tabular-nums text-ink-900">{fc(e.gross)}</p>
                    </div>
                    <div>
                      <p className="text-xs text-ink-500">{t("cols.commission")}</p>
                      <p className="whitespace-nowrap font-semibold tabular-nums text-ink-900">{fc(e.commission)}</p>
                    </div>
                  </div>
                  <div className="flex w-24 flex-col items-start gap-1 sm:items-end">
                    <Pill status={e.status}>{t(`status.${e.status}`)}</Pill>
                  </div>
                </button>
              </li>
            ))}
          </ul>
        )}
        {meta && meta.total > 0 && <Pagination meta={meta} page={page} setPage={setPage} showing={t("showing", { from: meta.from ?? 0, to: meta.to ?? 0, total: meta.total })} />}
      </section>

      {open !== null && <DetailDialog id={open} onClose={() => setOpen(null)} onChanged={load} />}
    </div>
  );
}

function Poster({ e, big }: { e: Pick<Row, "poster_url">; big?: boolean }) {
  return e.poster_url ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={e.poster_url} alt="" className={cn("shrink-0 rounded-xl object-cover ring-1 ring-ink-100", big ? "size-16" : "size-11")} />
  ) : (
    <span className={cn("grid shrink-0 place-items-center rounded-xl bg-brand-100 text-brand-700", big ? "size-16" : "size-11")}>
      <CalendarDays className={big ? "size-7" : "size-5"} aria-hidden />
    </span>
  );
}

function DetailDialog({ id, onClose, onChanged }: { id: number; onClose: () => void; onChanged: () => void }) {
  const t = useTranslations("dashboard.admin.events");
  const tp = useTranslations("dashboard.payouts.methods");
  const locale = useLocale();
  const [d, setD] = useState<Detail | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [cancelling, setCancelling] = useState(false);

  const load = useCallback(() => {
    api<{ data: Detail }>(`/admin/events/${id}`, { locale })
      .then((r) => setD(r.data))
      .catch((e) => setError(e instanceof Error ? e.message : "Error"));
  }, [id, locale]);

  useEffect(() => load(), [load]);

  useEffect(() => {
    if (cancelling) return;
    const k = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [onClose, cancelling]);

  const fc = (n: number) => formatFcfa(n, locale);
  const nf = (n: number) => n.toLocaleString(locale === "en" ? "en-US" : "fr-FR");
  const method = (p: string | null) => (p ? (p === "cash" ? t("refunds.cash") : tp.has(p) ? tp(p) : p) : "—");

  if (cancelling && d) {
    return (
      <CancelEventDialog
        title={d.title}
        sold={d.sold}
        endpoint={`/admin/events/${d.id}/cancel`}
        onClose={() => setCancelling(false)}
        onDone={(message) => {
          setCancelling(false);
          setNotice(message);
          load();
          onChanged();
        }}
      />
    );
  }

  const due = d?.refunds.filter((r) => r.status === "due") ?? [];

  return (
    <Dialog labelledBy="event-title" onClose={onClose}>
      <div className="p-5 sm:p-7">
        {!d ? (
          <div className="grid h-48 place-items-center">{error ? <p className="text-sm text-red-600">{error}</p> : <Loader2 className="size-6 animate-spin text-brand-500" aria-hidden />}</div>
        ) : (
          <>
            <div className="flex items-start gap-4">
              <Poster e={d} big />
              <div className="min-w-0 flex-1">
                <h2 id="event-title" className="font-display text-xl font-extrabold text-ink-900">
                  {d.title}
                </h2>
                <div className="mt-1 flex flex-wrap items-center gap-2">
                  <Pill status={d.status}>{t(`status.${d.status}`)}</Pill>
                  {d.organizer && <span className="text-xs text-ink-500">{d.organizer.name}</span>}
                </div>
              </div>
              <button type="button" onClick={onClose} aria-label={t("close")} className="grid size-9 shrink-0 place-items-center rounded-full text-ink-500 hover:bg-ink-100">
                <X className="size-5" aria-hidden />
              </button>
            </div>

            {notice && <p className="mt-4 rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-800 ring-1 ring-emerald-200">{notice}</p>}

            <dl className="mt-5 grid gap-2 text-sm sm:grid-cols-2">
              <Info icon={CalendarDays} value={d.starts_at ? `${dateTime(d.starts_at, locale).date} · ${dateTime(d.starts_at, locale).time}` : "—"} />
              <Info icon={MapPin} value={d.venue || "—"} />
              <Info icon={Building2} value={[d.organizer?.name, d.organizer_contact.phone, d.organizer_contact.email].filter(Boolean).join(" · ") || "—"} />
            </dl>

            {d.cancellation && (
              <div className="mt-4 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-800 ring-1 ring-red-200">
                <p className="font-semibold">{t("cancelledBy", { by: d.cancellation.by ?? "—", date: d.cancellation.at ? dateTime(d.cancellation.at, locale).date : "—" })}</p>
                {d.cancellation.reason && <p className="mt-0.5">“{d.cancellation.reason}”</p>}
              </div>
            )}

            <div className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-4">
              <Figure label={t("fig.sold")} value={`${nf(d.sold)} / ${nf(d.capacity)}`} />
              <Figure label={t("fig.sales")} value={fc(d.gross)} />
              <Figure label={t("fig.commission")} value={fc(d.commission)} />
              <Figure label={t("fig.checkedIn")} value={nf(d.checked_in)} />
            </div>
            <p className="mt-2 text-xs text-ink-500">
              {t("channels", { online: fc(d.channels.online.gross), onlineOrders: d.channels.online.orders, pos: fc(d.channels.pos.gross), posOrders: d.channels.pos.orders })}
            </p>

            {d.categories.length > 0 && (
              <div className="mt-5 overflow-x-auto rounded-xl ring-1 ring-ink-100">
                <table className="w-full text-sm">
                  <thead className="bg-ink-50 text-left text-xs text-ink-500">
                    <tr>
                      <th className="px-3 py-2 font-semibold">{t("cat.name")}</th>
                      <th className="px-3 py-2 text-right font-semibold">{t("cat.price")}</th>
                      <th className="px-3 py-2 text-right font-semibold">{t("cat.sold")}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-ink-100">
                    {d.categories.map((c) => (
                      <tr key={c.name}>
                        <td className="px-3 py-2 text-ink-800">{c.name}</td>
                        <td className="whitespace-nowrap px-3 py-2 text-right tabular-nums">{fc(c.price)}</td>
                        <td className="whitespace-nowrap px-3 py-2 text-right tabular-nums">
                          {nf(c.sold)} / {nf(c.quota)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {d.status === "cancelled" && d.refunds.length > 0 && (
              <div className="mt-6">
                <p className="text-sm font-semibold text-ink-900">{t("refunds.title", { due: due.length, total: d.refunds.length })}</p>
                <p className="text-xs text-ink-500">{t("refunds.hint")}</p>
                <ul className="mt-3 space-y-2">
                  {d.refunds.map((r) => (
                    <RefundRow key={r.reference} r={r} method={method(r.provider ?? (r.channel === "pos" ? "cash" : null))} onDone={(res) => (setD(res.data), setNotice(res.message), onChanged())} />
                  ))}
                </ul>
              </div>
            )}

            <div className="mt-6 flex flex-col-reverse gap-2 border-t border-ink-100 pt-5 sm:flex-row sm:justify-end">
              {d.status !== "draft" && d.visibility !== "private" && (
                <Link href={`/events/${d.slug}`} target="_blank" className="inline-flex h-11 items-center justify-center gap-2 rounded-xl px-5 text-sm font-semibold text-ink-700 ring-1 ring-ink-200 hover:bg-ink-50">
                  <ExternalLink className="size-4" aria-hidden />
                  {t("view")}
                </Link>
              )}
              {d.cancellable && (
                <button type="button" onClick={() => setCancelling(true)} className="inline-flex h-11 items-center justify-center gap-2 rounded-xl px-5 text-sm font-semibold text-red-700 ring-1 ring-red-200 hover:bg-red-50">
                  <CalendarX2 className="size-4" aria-hidden />
                  {t("cancel")}
                </button>
              )}
            </div>
          </>
        )}
      </div>
    </Dialog>
  );
}

/** One order to refund: who to pay back and how, then the transfer reference once it is done. */
function RefundRow({ r, method, onDone }: { r: Refund; method: string; onDone: (res: { data: Detail; message: string }) => void }) {
  const t = useTranslations("dashboard.admin.events.refunds");
  const locale = useLocale();
  const [open, setOpen] = useState(false);
  const [ref, setRef] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function save() {
    setBusy(true);
    setError(null);
    try {
      onDone(await api<{ data: Detail; message: string }>(`/admin/orders/${r.reference}/refunded`, { method: "POST", locale, body: { transaction_ref: ref.trim() } }));
    } catch (e) {
      setError(e instanceof ApiError ? (Object.values(e.errors)[0]?.[0] ?? e.message) : e instanceof Error ? e.message : "");
      setBusy(false);
    }
  }

  return (
    <li className={cn("rounded-xl p-3 text-sm ring-1", r.status === "refunded" ? "bg-emerald-50/50 ring-emerald-100" : "ring-ink-100")}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0">
          <p className="font-semibold text-ink-900">
            {r.buyer} <span className="font-mono text-xs font-normal text-brand-700">{r.reference}</span>
          </p>
          <p className="text-xs text-ink-500">{[method, r.payer_phone ?? r.phone, r.email].filter(Boolean).join(" · ")}</p>
        </div>
        <div className="flex items-center gap-3">
          <span className="whitespace-nowrap font-semibold tabular-nums text-ink-900">{formatFcfa(r.total, locale)}</span>
          {r.status === "refunded" ? (
            <Pill status="paid">
              <CheckCircle2 className="-ml-0.5 mr-1 size-3.5" aria-hidden />
              {t("done")}
            </Pill>
          ) : (
            !open && (
              <button type="button" onClick={() => setOpen(true)} className="h-9 rounded-lg px-3 text-xs font-semibold text-brand-700 ring-1 ring-brand-300 hover:bg-brand-50">
                {t("mark")}
              </button>
            )
          )}
        </div>
      </div>
      {r.status === "refunded" && r.transaction_ref && (
        <p className="mt-1 text-xs text-emerald-800">{t("doneWith", { ref: r.transaction_ref, date: r.refunded_at ? dateTime(r.refunded_at, locale).date : "" })}</p>
      )}
      {open && r.status === "due" && (
        <div className="mt-3 flex flex-col gap-2 sm:flex-row">
          <input value={ref} onChange={(e) => setRef(e.target.value)} placeholder={t("refPlaceholder")} aria-label={t("ref")} maxLength={100} className={cn(FIELD, "sm:flex-1")} />
          <div className="flex gap-2">
            <button type="button" onClick={() => setOpen(false)} disabled={busy} className="h-11 flex-1 rounded-xl px-4 text-sm font-semibold text-ink-600 ring-1 ring-ink-200 sm:flex-none">
              {t("back")}
            </button>
            <button type="button" onClick={save} disabled={busy || !ref.trim()} className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-brand-600 px-4 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-50 sm:flex-none">
              {busy && <Loader2 className="size-4 animate-spin" aria-hidden />}
              {t("save")}
            </button>
          </div>
        </div>
      )}
      {error && <p className="mt-2 text-xs text-red-600">{error}</p>}
    </li>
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
