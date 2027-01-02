"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { ArrowDown, ArrowUp, ExternalLink, FileText, Handshake, ImagePlus, Inbox, Loader2, Mail, MailOpen, Pencil, Phone, Reply, Search, Trash2, X } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { api, sendForm } from "@/lib/api";
import { cn } from "@/lib/cn";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { Dialog, FIELD, Pagination, dateTime } from "@/components/dashboard/list-ui";
import type { ListMeta } from "@/components/dashboard/list-ui";
import { AdminHero, Card } from "./admin-ui";

type Message = { id: number; name: string; email: string; phone: string | null; subject: string | null; message: string; read: boolean; created_at: string };
type Partner = { id: number; name: string; url: string | null; logo_url: string };
type LegalPage = { slug: "terms" | "privacy"; title_fr: string; title_en: string; body_fr: string; body_en: string; is_published: boolean; updated_at: string | null };

const TABS = ["messages", "partners", "pages"] as const;
type Tab = (typeof TABS)[number];
const BTN = "inline-flex h-10 items-center justify-center gap-2 rounded-xl px-4 text-sm font-semibold transition-colors disabled:opacity-60";
const ICON_BTN = "grid size-8 shrink-0 sm:size-9 place-items-center rounded-lg text-ink-500 hover:bg-ink-100 hover:text-ink-800 disabled:opacity-30 disabled:hover:bg-transparent";

/** N1 content (section 6): contact inbox, partner logos of the home page, legal pages. */
export function AdminContent() {
  return (
    <DashboardShell role="super_admin">
      <Body />
    </DashboardShell>
  );
}

function Body() {
  const t = useTranslations("dashboard.admin.content");
  const params = useSearchParams();
  const initial = params.get("tab");
  const [tab, setTab] = useState<Tab>(TABS.includes(initial as never) ? (initial as Tab) : "messages");
  const [unread, setUnread] = useState<number | null>(null);
  const icons = { messages: Inbox, partners: Handshake, pages: FileText };

  const pick = (k: Tab) => {
    setTab(k);
    const url = new URL(window.location.href);
    url.searchParams.set("tab", k);
    window.history.replaceState(null, "", url);
  };

  return (
    <div className="space-y-6">
      <AdminHero a={t("titleA")} b={t("titleB")} sub={t("sub")} />
      <div className="-mx-1 flex gap-1 overflow-x-auto px-1" role="tablist">
        {TABS.map((k) => {
          const Icon = icons[k];
          return (
            <button
              key={k}
              type="button"
              role="tab"
              aria-selected={tab === k}
              onClick={() => pick(k)}
              className={cn("inline-flex h-10 shrink-0 items-center gap-2 rounded-xl px-4 text-sm font-semibold ring-1", tab === k ? "bg-brand-600 text-white ring-brand-600" : "bg-white text-ink-700 ring-ink-200 hover:bg-ink-50")}
            >
              <Icon className="size-4" aria-hidden />
              {t(`tabs.${k}`)}
              {k === "messages" && !!unread && <span className={cn("rounded-full px-1.5 text-xs tabular-nums", tab === k ? "bg-white/20" : "bg-brand-100 text-brand-700")}>{unread}</span>}
            </button>
          );
        })}
      </div>
      {tab === "messages" && <Messages onUnread={setUnread} />}
      {tab === "partners" && <Partners />}
      {tab === "pages" && <Pages />}
    </div>
  );
}

// ---- Contact messages ------------------------------------------------------

const FILTERS = ["all", "unread", "read"] as const;

function Messages({ onUnread }: { onUnread: (n: number) => void }) {
  const t = useTranslations("dashboard.admin.content.messages");
  const td = useTranslations("dashboard");
  const locale = useLocale();
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>("all");
  const [q, setQ] = useState("");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [rows, setRows] = useState<Message[] | null>(null);
  const [meta, setMeta] = useState<ListMeta | null>(null);
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [error, setError] = useState<string | null>(null);
  const [open, setOpen] = useState<Message | null>(null);

  const load = useCallback(async () => {
    const qs = new URLSearchParams({ page: String(page) });
    if (filter !== "all") qs.set("status", filter);
    if (query) qs.set("q", query);
    try {
      const r = await api<{ data: Message[]; meta: ListMeta; counts: Record<string, number> }>(`/admin/messages?${qs}`, { locale });
      setRows(r.data);
      setMeta(r.meta);
      setCounts(r.counts);
      onUnread(r.counts.unread ?? 0);
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : td("retry"));
    }
  }, [page, filter, query, locale, td, onUnread]);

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

  const show = async (m: Message) => {
    setOpen(m);
    if (!m.read) {
      await api(`/admin/messages/${m.id}`, { method: "PATCH", body: { read: true }, locale }).catch(() => null);
      load();
    }
  };

  return (
    <section className="overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-ink-100">
      <div className="flex flex-col gap-3 border-b border-ink-100 p-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="-mx-1 flex gap-1 overflow-x-auto px-1" role="tablist">
          {FILTERS.map((k) => (
            <button
              key={k}
              type="button"
              role="tab"
              aria-selected={filter === k}
              onClick={() => (setFilter(k), setPage(1))}
              className={cn("inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg px-3 text-sm font-semibold", filter === k ? "bg-brand-600 text-white" : "text-ink-600 hover:bg-ink-50")}
            >
              {t(`filters.${k}`)}
              <span className={cn("rounded-full px-1.5 text-xs tabular-nums", filter === k ? "bg-white/20" : "bg-ink-100 text-ink-600")}>{counts[k] ?? 0}</span>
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
          {rows.map((m) => (
            <li key={m.id}>
              <button type="button" onClick={() => show(m)} className={cn("flex w-full items-start gap-3 px-5 py-4 text-left hover:bg-brand-50/40", !m.read && "bg-brand-50/30")}>
                <span className={cn("mt-0.5 grid size-9 shrink-0 place-items-center rounded-full", m.read ? "bg-ink-100 text-ink-500" : "bg-brand-100 text-brand-700")}>
                  {m.read ? <MailOpen className="size-4" aria-hidden /> : <Mail className="size-4" aria-hidden />}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline justify-between gap-3">
                    <p className={cn("truncate text-ink-900", m.read ? "font-medium" : "font-bold")}>{m.name}</p>
                    <span className="shrink-0 text-xs text-ink-500">{dateTime(m.created_at, locale).date}</span>
                  </div>
                  <p className="truncate text-sm font-semibold text-ink-700">{m.subject || t("noSubject")}</p>
                  <p className="line-clamp-1 text-sm text-ink-500">{m.message}</p>
                </div>
              </button>
            </li>
          ))}
        </ul>
      )}
      {meta && meta.total > 0 && <Pagination meta={meta} page={page} setPage={setPage} showing={t("showing", { from: meta.from ?? 0, to: meta.to ?? 0, total: meta.total })} />}

      {open && (
        <MessageDialog
          m={open}
          onClose={() => setOpen(null)}
          onChanged={() => {
            setOpen(null);
            load();
          }}
        />
      )}
    </section>
  );
}

function MessageDialog({ m, onClose, onChanged }: { m: Message; onClose: () => void; onChanged: () => void }) {
  const t = useTranslations("dashboard.admin.content.messages");
  const locale = useLocale();
  const [busy, setBusy] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const when = dateTime(m.created_at, locale);
  const subject = m.subject || t("noSubject");

  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [onClose]);

  const act = async (fn: () => Promise<unknown>) => {
    setBusy(true);
    try {
      await fn();
      onChanged();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Error");
      setBusy(false);
    }
  };

  return (
    <Dialog labelledBy="msg-title" onClose={onClose}>
      <div className="p-5 sm:p-7">
        <div className="flex items-start gap-3">
          <div className="min-w-0 flex-1">
            <h2 id="msg-title" className="font-display text-xl font-extrabold text-ink-900">
              {subject}
            </h2>
            <p className="mt-1 text-sm text-ink-500">{t("received", { date: when.date, time: when.time })}</p>
          </div>
          <button type="button" onClick={onClose} aria-label={t("close")} className="grid size-9 shrink-0 place-items-center rounded-full text-ink-500 hover:bg-ink-100">
            <X className="size-5" aria-hidden />
          </button>
        </div>

        <dl className="mt-5 space-y-1.5 rounded-xl bg-ink-50 p-4 text-sm">
          <div className="flex gap-2">
            <dt className="w-20 shrink-0 text-ink-500">{t("from")}</dt>
            <dd className="min-w-0 font-semibold text-ink-900">{m.name}</dd>
          </div>
          <div className="flex gap-2">
            <dt className="w-20 shrink-0 text-ink-500">{t("email")}</dt>
            <dd className="min-w-0 break-all">
              <a href={`mailto:${m.email}`} className="text-brand-700 hover:underline">
                {m.email}
              </a>
            </dd>
          </div>
          {m.phone && (
            <div className="flex gap-2">
              <dt className="w-20 shrink-0 text-ink-500">{t("phone")}</dt>
              <dd>
                <a href={`tel:${m.phone}`} className="text-brand-700 hover:underline">
                  {m.phone}
                </a>
              </dd>
            </div>
          )}
        </dl>

        <p className="mt-4 whitespace-pre-line break-words text-sm leading-relaxed text-ink-800">{m.message}</p>
        {error && <p className="mt-4 text-sm text-red-600">{error}</p>}

        <div className="mt-6 flex flex-wrap items-center gap-2 border-t border-ink-100 pt-4">
          <a href={`mailto:${m.email}?subject=${encodeURIComponent(`Re: ${subject}`)}`} className={cn(BTN, "bg-brand-600 text-white hover:bg-brand-700")}>
            <Reply className="size-4" aria-hidden />
            {t("reply")}
          </a>
          {m.phone && (
            <a href={`tel:${m.phone}`} className={cn(BTN, "bg-white text-ink-800 ring-1 ring-ink-200 hover:bg-ink-50")}>
              <Phone className="size-4" aria-hidden />
              {t("call")}
            </a>
          )}
          <button type="button" disabled={busy} onClick={() => act(() => api(`/admin/messages/${m.id}`, { method: "PATCH", body: { read: false }, locale }))} className={cn(BTN, "bg-white text-ink-800 ring-1 ring-ink-200 hover:bg-ink-50")}>
            <Mail className="size-4" aria-hidden />
            {t("markUnread")}
          </button>
          <div className="ml-auto">
            {confirm ? (
              <span className="flex items-center gap-2">
                <span className="text-sm text-ink-600">{t("confirmDelete")}</span>
                <button type="button" disabled={busy} onClick={() => act(() => api(`/admin/messages/${m.id}`, { method: "DELETE", locale }))} className={cn(BTN, "bg-red-600 text-white hover:bg-red-700")}>
                  {busy ? <Loader2 className="size-4 animate-spin" aria-hidden /> : t("yesDelete")}
                </button>
                <button type="button" onClick={() => setConfirm(false)} className={cn(BTN, "px-3 text-ink-600 hover:bg-ink-100")}>
                  {t("no")}
                </button>
              </span>
            ) : (
              <button type="button" onClick={() => setConfirm(true)} className={cn(BTN, "text-red-600 hover:bg-red-50")}>
                <Trash2 className="size-4" aria-hidden />
                {t("delete")}
              </button>
            )}
          </div>
        </div>
      </div>
    </Dialog>
  );
}

// ---- Partners --------------------------------------------------------------

function Partners() {
  const t = useTranslations("dashboard.admin.content.partners");
  const locale = useLocale();
  const [items, setItems] = useState<Partner[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [editing, setEditing] = useState<Partner | "new" | null>(null);
  const [busy, setBusy] = useState<number | null>(null);

  useEffect(() => {
    api<{ data: Partner[] }>("/admin/partners", { locale })
      .then((r) => setItems(r.data))
      .catch((e) => setError(e instanceof Error ? e.message : "Error"));
  }, [locale]);

  const run = async (id: number, fn: () => Promise<{ data: Partner[]; message?: string }>) => {
    setBusy(id);
    try {
      const r = await fn();
      setItems(r.data);
      setNotice(r.message ?? null);
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Error");
    } finally {
      setBusy(null);
    }
  };

  return (
    <Card
      title={t("title")}
      icon={Handshake}
      action={
        <button type="button" onClick={() => setEditing("new")} className={cn(BTN, "bg-brand-600 text-white hover:bg-brand-700")}>
          <ImagePlus className="size-4" aria-hidden />
          {t("add")}
        </button>
      }
    >
      <p className="-mt-2 mb-4 text-sm text-ink-500">{t("hint")}</p>
      {notice && <p className="mb-4 rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-800 ring-1 ring-emerald-200">{notice}</p>}
      {error && <p className="mb-4 text-sm text-red-600">{error}</p>}
      {!items ? (
        <div className="grid h-32 place-items-center">
          <Loader2 className="size-6 animate-spin text-brand-500" aria-hidden />
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-xl border border-dashed border-ink-200 px-5 py-10 text-center text-sm text-ink-500">{t("empty")}</div>
      ) : (
        <ul className="divide-y divide-ink-100 rounded-xl ring-1 ring-ink-100">
          {items.map((p, i) => (
            <li key={p.id} className="flex items-center gap-2.5 px-2.5 py-3 sm:gap-3 sm:px-4">
              <span className="grid h-11 w-14 shrink-0 place-items-center rounded-lg bg-white p-1 ring-1 ring-ink-100 sm:h-12 sm:w-28 sm:p-1.5">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={p.logo_url} alt="" className="max-h-full max-w-full object-contain" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold text-ink-900">{p.name}</p>
                {p.url ? (
                  <a href={p.url} target="_blank" rel="noopener noreferrer" className="inline-flex max-w-full items-center gap-1 truncate text-xs text-brand-700 hover:underline">
                    <span className="truncate">{p.url.replace(/^https?:\/\//, "")}</span>
                    <ExternalLink className="size-3 shrink-0" aria-hidden />
                  </a>
                ) : (
                  <p className="text-xs text-ink-400">{t("noLink")}</p>
                )}
              </div>
              <div className="flex shrink-0 items-center">
                <button type="button" disabled={i === 0 || busy !== null} onClick={() => run(p.id, () => api(`/admin/partners/${p.id}/move`, { method: "POST", body: { direction: "up" }, locale }))} aria-label={t("up")} title={t("up")} className={ICON_BTN}>
                  <ArrowUp className="size-4" aria-hidden />
                </button>
                <button type="button" disabled={i === items.length - 1 || busy !== null} onClick={() => run(p.id, () => api(`/admin/partners/${p.id}/move`, { method: "POST", body: { direction: "down" }, locale }))} aria-label={t("down")} title={t("down")} className={ICON_BTN}>
                  <ArrowDown className="size-4" aria-hidden />
                </button>
                <button type="button" onClick={() => setEditing(p)} aria-label={t("edit")} title={t("edit")} className={ICON_BTN}>
                  <Pencil className="size-4" aria-hidden />
                </button>
                <button
                  type="button"
                  disabled={busy !== null}
                  onClick={() => window.confirm(t("confirmDelete", { name: p.name })) && run(p.id, () => api(`/admin/partners/${p.id}`, { method: "DELETE", locale }))}
                  aria-label={t("delete")}
                  title={t("delete")}
                  className={cn(ICON_BTN, "hover:bg-red-50 hover:text-red-600")}
                >
                  {busy === p.id ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <Trash2 className="size-4" aria-hidden />}
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      {editing && (
        <PartnerDialog
          partner={editing === "new" ? null : editing}
          onClose={() => setEditing(null)}
          onSaved={(r) => {
            setItems(r.data);
            setNotice(r.message ?? null);
            setEditing(null);
          }}
        />
      )}
    </Card>
  );
}

function PartnerDialog({ partner, onClose, onSaved }: { partner: Partner | null; onClose: () => void; onSaved: (r: { data: Partner[]; message?: string }) => void }) {
  const t = useTranslations("dashboard.admin.content.partners");
  const locale = useLocale();
  const [name, setName] = useState(partner?.name ?? "");
  const [url, setUrl] = useState(partner?.url ?? "");
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(partner?.logo_url ?? null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!file) return;
    const u = URL.createObjectURL(file);
    setPreview(u);
    return () => URL.revokeObjectURL(u);
  }, [file]);

  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [onClose]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!partner && !file) return setError(t("logoRequired"));
    setBusy(true);
    const form = new FormData();
    form.append("name", name.trim());
    if (url.trim()) form.append("url", url.trim());
    if (file) form.append("logo", file);
    try {
      onSaved(await sendForm<{ data: Partner[]; message?: string }>(partner ? `/admin/partners/${partner.id}` : "/admin/partners", form, { locale }));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error");
      setBusy(false);
    }
  };

  return (
    <Dialog labelledBy="partner-title" onClose={onClose}>
      <form onSubmit={submit} className="p-5 sm:p-7">
        <div className="flex items-start justify-between gap-3">
          <h2 id="partner-title" className="font-display text-xl font-extrabold text-ink-900">
            {partner ? t("editTitle") : t("addTitle")}
          </h2>
          <button type="button" onClick={onClose} aria-label={t("close")} className="grid size-9 shrink-0 place-items-center rounded-full text-ink-500 hover:bg-ink-100">
            <X className="size-5" aria-hidden />
          </button>
        </div>

        <div className="mt-5 space-y-4">
          <div>
            <span className="mb-1.5 block text-sm font-semibold text-ink-800">{t("logo")}</span>
            <button type="button" onClick={() => input.current?.click()} className="flex w-full items-center gap-4 rounded-xl border border-dashed border-ink-300 p-3 text-left hover:border-brand-400 hover:bg-brand-50/40">
              <span className="grid h-16 w-28 shrink-0 place-items-center rounded-lg bg-white p-2 ring-1 ring-ink-100">
                {preview ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={preview} alt="" className="max-h-full max-w-full object-contain" />
                ) : (
                  <ImagePlus className="size-6 text-ink-400" aria-hidden />
                )}
              </span>
              <span className="text-sm">
                <span className="block font-semibold text-brand-700">{preview ? t("changeLogo") : t("chooseLogo")}</span>
                <span className="text-xs text-ink-500">{t("logoHint")}</span>
              </span>
            </button>
            <input ref={input} type="file" accept="image/png,image/jpeg,image/webp,image/svg+xml" className="sr-only" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
          </div>
          <label className="block">
            <span className="mb-1.5 block text-sm font-semibold text-ink-800">{t("name")}</span>
            <input value={name} onChange={(e) => setName(e.target.value)} required maxLength={120} className={FIELD} />
          </label>
          <label className="block">
            <span className="mb-1.5 block text-sm font-semibold text-ink-800">
              {t("url")} <span className="font-normal text-ink-400">{t("optional")}</span>
            </span>
            <input value={url} onChange={(e) => setUrl(e.target.value)} type="url" placeholder="https://" maxLength={255} className={FIELD} />
          </label>
        </div>

        {error && <p className="mt-4 text-sm text-red-600">{error}</p>}
        <div className="mt-6 flex justify-end gap-2">
          <button type="button" onClick={onClose} className={cn(BTN, "text-ink-700 hover:bg-ink-100")}>
            {t("cancel")}
          </button>
          <button type="submit" disabled={busy || !name.trim()} className={cn(BTN, "bg-brand-600 text-white hover:bg-brand-700")}>
            {busy && <Loader2 className="size-4 animate-spin" aria-hidden />}
            {t("save")}
          </button>
        </div>
      </form>
    </Dialog>
  );
}

// ---- Legal pages -----------------------------------------------------------

function Pages() {
  const t = useTranslations("dashboard.admin.content.pages");
  const locale = useLocale();
  const [pages, setPages] = useState<LegalPage[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api<{ data: LegalPage[] }>("/admin/pages", { locale })
      .then((r) => setPages(r.data))
      .catch((e) => setError(e instanceof Error ? e.message : "Error"));
  }, [locale]);

  if (error) return <p className="text-sm text-red-600">{error}</p>;
  if (!pages)
    return (
      <div className="grid h-40 place-items-center">
        <Loader2 className="size-6 animate-spin text-brand-500" aria-hidden />
      </div>
    );

  return (
    <div className="space-y-6">
      <p className="rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-900 ring-1 ring-amber-200">{t("notice")}</p>
      {pages.map((p) => (
        <PageEditor key={p.slug} page={p} />
      ))}
    </div>
  );
}

function PageEditor({ page }: { page: LegalPage }) {
  const t = useTranslations("dashboard.admin.content.pages");
  const locale = useLocale();
  const [v, setV] = useState(page);
  const [lang, setLang] = useState<"fr" | "en">("fr");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const set = (k: keyof LegalPage, value: string | boolean) => setV((o) => ({ ...o, [k]: value }));
  const title = t(`name.${page.slug}`);

  const save = async (publish: boolean) => {
    setBusy(true);
    setMsg(null);
    try {
      const r = await api<{ data: LegalPage; message: string }>(`/admin/pages/${page.slug}`, {
        method: "PUT",
        locale,
        body: { title_fr: v.title_fr.trim() || t(`defaultFr.${page.slug}`), title_en: v.title_en.trim() || null, body_fr: v.body_fr || null, body_en: v.body_en || null, is_published: publish },
      });
      setV(r.data);
      setMsg({ ok: true, text: r.message });
    } catch (e) {
      setMsg({ ok: false, text: e instanceof Error ? e.message : "Error" });
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card
      title={title}
      icon={FileText}
      action={
        <span className={cn("inline-flex whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1", v.is_published ? "bg-emerald-50 text-emerald-700 ring-emerald-200" : "bg-ink-100 text-ink-600 ring-ink-200")}>
          {v.is_published ? t("online") : t("offline")}
        </span>
      }
    >
      <div className="mb-4 flex gap-1" role="tablist">
        {(["fr", "en"] as const).map((l) => (
          <button key={l} type="button" role="tab" aria-selected={lang === l} onClick={() => setLang(l)} className={cn("h-8 rounded-lg px-3 text-xs font-bold uppercase", lang === l ? "bg-ink-900 text-white" : "text-ink-600 hover:bg-ink-100")}>
            {t(`lang.${l}`)}
          </button>
        ))}
      </div>
      <label className="block">
        <span className="mb-1.5 block text-sm font-semibold text-ink-800">{t("pageTitle")}</span>
        <input
          value={lang === "fr" ? v.title_fr : v.title_en}
          onChange={(e) => set(lang === "fr" ? "title_fr" : "title_en", e.target.value)}
          placeholder={lang === "fr" ? t(`defaultFr.${page.slug}`) : t(`defaultEn.${page.slug}`)}
          maxLength={150}
          className={FIELD}
        />
      </label>
      <label className="mt-4 block">
        <span className="mb-1.5 block text-sm font-semibold text-ink-800">{t("body")}</span>
        <textarea
          value={lang === "fr" ? v.body_fr : v.body_en}
          onChange={(e) => set(lang === "fr" ? "body_fr" : "body_en", e.target.value)}
          rows={12}
          placeholder={t("bodyPlaceholder")}
          className={cn(FIELD, "h-auto min-h-56 py-3 leading-relaxed")}
        />
      </label>
      <p className="mt-1.5 text-xs text-ink-500">{lang === "en" ? t("enHint") : t("formatHint")}</p>

      {msg && <p className={cn("mt-4 text-sm", msg.ok ? "text-emerald-700" : "text-red-600")}>{msg.text}</p>}
      <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-ink-100 pt-4">
        <button type="button" disabled={busy || !v.body_fr.trim()} onClick={() => save(true)} className={cn(BTN, "bg-brand-600 text-white hover:bg-brand-700")}>
          {busy && <Loader2 className="size-4 animate-spin" aria-hidden />}
          {v.is_published ? t("saveOnline") : t("publish")}
        </button>
        <button type="button" disabled={busy} onClick={() => save(false)} className={cn(BTN, "bg-white text-ink-800 ring-1 ring-ink-200 hover:bg-ink-50")}>
          {v.is_published ? t("unpublish") : t("saveDraft")}
        </button>
        {v.is_published && (
          <Link href={`/legal/${page.slug}`} target="_blank" className="ml-auto inline-flex items-center gap-1 text-sm font-semibold text-brand-700 hover:underline">
            {t("view")}
            <ExternalLink className="size-3.5" aria-hidden />
          </Link>
        )}
        {!v.body_fr.trim() && <p className="w-full text-xs text-ink-500">{t("needBody")}</p>}
      </div>
    </Card>
  );
}
