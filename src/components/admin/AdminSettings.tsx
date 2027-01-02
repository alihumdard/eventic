"use client";

import { useCallback, useEffect, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { ArrowDown, ArrowUp, BadgePercent, Check, Copy, Eye, EyeOff, KeyRound, Loader2, MessageSquareQuote, Pencil, Plus, Save, Star, Trash2, Video, X } from "lucide-react";
import { ApiError, api } from "@/lib/api";
import { cn } from "@/lib/cn";
import { formatFcfa } from "@/lib/format";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { Dialog, FIELD } from "@/components/dashboard/list-ui";
import { AdminHero, Card, Pill } from "./admin-ui";

type Field = { name: string; secret: boolean; source: "settings" | "env" | null; value: string | null; hint: string | null };
type Provider = { key: string; connectable: boolean; configured: boolean; fields: Field[]; webhook_url: string };
type Testimonial = { id: number; author_name: string; author_role: string | null; author_role_en: string | null; quote_fr: string; quote_en: string | null; rating: number; is_approved: boolean; photo_url: string | null };
type Data = {
  fees: { commission_rate: number; service_fee: number; min_payout: number };
  sandbox: boolean;
  providers: Provider[];
  content: { video_url: string | null };
  testimonials: Testimonial[];
};

const TABS = ["fees", "payments", "testimonials", "content"] as const;
const PROVIDER: Record<string, string> = { wave: "Wave", airtel: "Airtel Money", nita: "NITA", amana: "AMANA" };

/** N1: platform settings. */
export function AdminSettings() {
  return (
    <DashboardShell role="super_admin">
      <Body />
    </DashboardShell>
  );
}

function Body() {
  const t = useTranslations("dashboard.admin.settings");
  const td = useTranslations("dashboard");
  const locale = useLocale();
  const [tab, setTab] = useState<(typeof TABS)[number]>("fees");
  const [data, setData] = useState<Data | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    api<Data>("/admin/settings", { locale })
      .then(setData)
      .catch((e) => setError(e instanceof Error ? e.message : td("retry")));
  }, [locale, td]);

  const apply = useCallback((d: Data & { message?: string }) => {
    setData(d);
    if (d.message) setNotice(d.message);
  }, []);

  useEffect(() => {
    if (!notice) return;
    const id = window.setTimeout(() => setNotice(null), 4000);
    return () => window.clearTimeout(id);
  }, [notice]);

  return (
    <div className="space-y-6">
      <AdminHero a={t("titleA")} b={t("titleB")} sub={t("sub")} />

      <div className="-mx-1 flex gap-1 overflow-x-auto px-1" role="tablist">
        {TABS.map((k) => (
          <button key={k} type="button" role="tab" aria-selected={tab === k} onClick={() => setTab(k)} className={cn("h-10 shrink-0 rounded-xl px-4 text-sm font-semibold", tab === k ? "bg-brand-600 text-white shadow-sm" : "bg-white text-ink-700 ring-1 ring-ink-200 hover:bg-ink-50")}>
            {t(`tabs.${k}`)}
          </button>
        ))}
      </div>

      {notice && (
        <p role="status" className="flex items-center gap-2 rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-800 ring-1 ring-emerald-200">
          <Check className="size-4" aria-hidden />
          {notice}
        </p>
      )}
      {error && <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700 ring-1 ring-red-200">{error}</p>}

      {!data ? (
        <div className="grid h-48 place-items-center rounded-2xl bg-white shadow-sm ring-1 ring-ink-100">
          <Loader2 className="size-6 animate-spin text-brand-500" aria-hidden />
        </div>
      ) : tab === "fees" ? (
        <Fees data={data} onSaved={apply} />
      ) : tab === "payments" ? (
        <Payments data={data} onSaved={apply} />
      ) : tab === "testimonials" ? (
        <Testimonials data={data} onSaved={apply} />
      ) : (
        <Content data={data} onSaved={apply} />
      )}
    </div>
  );
}

function useSave(onSaved: (d: Data & { message?: string }) => void) {
  const locale = useLocale();
  const [busy, setBusy] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const run = async (method: "PUT" | "POST" | "DELETE", path: string, body?: unknown) => {
    setBusy(true);
    setErrors({});
    setError(null);
    try {
      const d = await api<Data & { message?: string }>(path, { method, locale, body });
      onSaved(d);
      return true;
    } catch (e) {
      if (e instanceof ApiError && Object.keys(e.errors ?? {}).length) {
        setErrors(Object.fromEntries(Object.entries(e.errors as Record<string, string[]>).map(([k, v]) => [k, v[0] ?? ""])));
      } else setError(e instanceof Error ? e.message : "Error");
      return false;
    } finally {
      setBusy(false);
    }
  };
  return { busy, errors, error, run };
}

function Err({ msg }: { msg?: string }) {
  return msg ? <p className="mt-1 text-xs text-red-600">{msg}</p> : null;
}

function PasswordField({ value, onChange, error }: { value: string; onChange: (v: string) => void; error?: string }) {
  const t = useTranslations("dashboard.admin.settings");
  return (
    <label className="block">
      <span className="mb-1 block text-sm font-semibold text-ink-800">{t("password")}</span>
      <input type="password" autoComplete="current-password" value={value} onChange={(e) => onChange(e.target.value)} className={FIELD} />
      <span className="mt-1 block text-xs text-ink-500">{t("passwordHint")}</span>
      <Err msg={error} />
    </label>
  );
}

// ---- Fees ----------------------------------------------------------------------------------------

function Fees({ data, onSaved }: { data: Data; onSaved: (d: Data) => void }) {
  const t = useTranslations("dashboard.admin.settings.fees");
  const locale = useLocale();
  const [rate, setRate] = useState(String(data.fees.commission_rate));
  const [fee, setFee] = useState(String(data.fees.service_fee));
  const [min, setMin] = useState(String(data.fees.min_payout));
  const [pw, setPw] = useState("");
  const { busy, errors, error, run } = useSave(onSaved);
  const r = Number(rate.replace(",", "."));
  const sample = 10000;

  return (
    <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_22rem]">
      <Card title={t("title")} icon={BadgePercent}>
        <div className="grid gap-5 md:grid-cols-3">
          <label className="block">
            <span className="mb-1 block text-sm font-semibold text-ink-800">{t("rate")}</span>
            <div className="relative">
              <input inputMode="decimal" value={rate} onChange={(e) => setRate(e.target.value.replace(/[^\d.,]/g, ""))} className={cn(FIELD, "pr-9 tabular-nums")} />
              <span className="pointer-events-none absolute inset-y-0 right-3 grid place-items-center text-sm text-ink-500">%</span>
            </div>
            <span className="mt-1 block text-xs text-ink-500">{t("rateHint")}</span>
            <Err msg={errors.commission_rate} />
          </label>
          <label className="block">
            <span className="mb-1 block text-sm font-semibold text-ink-800">{t("fee")}</span>
            <div className="relative">
              <input inputMode="numeric" value={fee} onChange={(e) => setFee(e.target.value.replace(/\D/g, ""))} className={cn(FIELD, "pr-16 tabular-nums")} />
              <span className="pointer-events-none absolute inset-y-0 right-3 grid place-items-center text-sm text-ink-500">FCFA</span>
            </div>
            <span className="mt-1 block text-xs text-ink-500">{t("feeHint")}</span>
            <Err msg={errors.service_fee} />
          </label>
          <label className="block">
            <span className="mb-1 block text-sm font-semibold text-ink-800">{t("min")}</span>
            <div className="relative">
              <input inputMode="numeric" value={min} onChange={(e) => setMin(e.target.value.replace(/\D/g, ""))} className={cn(FIELD, "pr-16 tabular-nums")} />
              <span className="pointer-events-none absolute inset-y-0 right-3 grid place-items-center text-sm text-ink-500">FCFA</span>
            </div>
            <span className="mt-1 block text-xs text-ink-500">{t("minHint")}</span>
            <Err msg={errors.min_payout} />
          </label>
        </div>
        <div className="mt-6 grid gap-4 border-t border-ink-100 pt-5 md:grid-cols-[minmax(0,1fr)_auto] md:items-end">
          <PasswordField value={pw} onChange={setPw} error={errors.current_password} />
          <button
            type="button"
            disabled={busy || !pw}
            onClick={async () => (await run("PUT", "/admin/settings/fees", { commission_rate: r, service_fee: Number(fee || 0), min_payout: Number(min || 0), current_password: pw })) && setPw("")}
            className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-brand-600 px-6 text-sm font-bold text-white hover:bg-brand-700 disabled:opacity-50 md:mb-5"
          >
            {busy ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <Save className="size-4" aria-hidden />}
            {t("save")}
          </button>
        </div>
        {error && <p className="mt-3 text-sm text-red-600">{error}</p>}
      </Card>

      <Card title={t("example")}>
        <dl className="space-y-2 text-sm">
          <div className="flex justify-between gap-3">
            <dt className="text-ink-600">{t("exTicket")}</dt>
            <dd className="tabular-nums">{formatFcfa(sample, locale)}</dd>
          </div>
          <div className="flex justify-between gap-3">
            <dt className="text-ink-600">{t("exFee")}</dt>
            <dd className="tabular-nums">+ {formatFcfa(Number(fee || 0), locale)}</dd>
          </div>
          <div className="flex justify-between gap-3 border-t border-ink-100 pt-2 font-semibold">
            <dt>{t("exBuyer")}</dt>
            <dd className="tabular-nums">{formatFcfa(sample + Number(fee || 0), locale)}</dd>
          </div>
          <div className="flex justify-between gap-3 pt-2">
            <dt className="text-ink-600">{t("exCommission", { rate: Number.isNaN(r) ? 0 : r })}</dt>
            <dd className="tabular-nums text-emerald-700">{formatFcfa(Math.round((sample * (Number.isNaN(r) ? 0 : r)) / 100), locale)}</dd>
          </div>
          <div className="flex justify-between gap-3 font-semibold">
            <dt>{t("exOrganizer")}</dt>
            <dd className="tabular-nums">{formatFcfa(sample - Math.round((sample * (Number.isNaN(r) ? 0 : r)) / 100), locale)}</dd>
          </div>
        </dl>
        <p className="mt-3 text-xs text-ink-500">{t("future")}</p>
      </Card>
    </div>
  );
}

// ---- Payment providers ---------------------------------------------------------------------------

function Payments({ data, onSaved }: { data: Data; onSaved: (d: Data) => void }) {
  const t = useTranslations("dashboard.admin.settings.payments");
  return (
    <div className="space-y-6">
      {data.sandbox && <p className="rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-900 ring-1 ring-amber-200">{t("sandbox")}</p>}
      <div className="grid items-start gap-6 xl:grid-cols-2">
        {data.providers.map((p) => (p.connectable ? <ProviderCard key={p.key} p={p} onSaved={onSaved} /> : <Unconnected key={p.key} p={p} />))}
      </div>
      <p className="text-xs text-ink-500">{t("security")}</p>
    </div>
  );
}

function ProviderCard({ p, onSaved }: { p: Provider; onSaved: (d: Data) => void }) {
  const t = useTranslations("dashboard.admin.settings.payments");
  const [values, setValues] = useState<Record<string, string>>(() => Object.fromEntries(p.fields.map((f) => [f.name, f.secret ? "" : (f.value ?? "")])));
  const [show, setShow] = useState<Record<string, boolean>>({});
  const [clear, setClear] = useState<string[]>([]);
  const [pw, setPw] = useState("");
  const [copied, setCopied] = useState(false);
  const { busy, errors, error, run } = useSave(onSaved);

  return (
    <Card
      title={PROVIDER[p.key] ?? p.key}
      icon={KeyRound}
      action={<Pill status={p.configured ? "verified" : "pending"}>{p.configured ? t("connected") : t("notConnected")}</Pill>}
    >
      <div className="space-y-4">
        {p.fields.map((f) => (
          <label key={f.name} className="block">
            <span className="mb-1 flex items-center justify-between gap-2 text-sm font-semibold text-ink-800">
              {t(`fields.${f.name}`)}
              {f.source && <span className="text-xs font-normal text-ink-500">{t(`source.${f.source}`)}</span>}
            </span>
            <div className="relative">
              <input
                type={f.secret && !show[f.name] ? "password" : "text"}
                autoComplete="off"
                spellCheck={false}
                value={values[f.name] ?? ""}
                disabled={clear.includes(f.name)}
                onChange={(e) => setValues((v) => ({ ...v, [f.name]: e.target.value }))}
                placeholder={f.secret ? (f.hint ? t("keep", { hint: f.hint }) : t("empty")) : ""}
                className={cn(FIELD, "font-mono text-sm", f.secret && "pr-11")}
              />
              {f.secret && (
                <button type="button" onClick={() => setShow((s) => ({ ...s, [f.name]: !s[f.name] }))} aria-label={t("toggle")} className="absolute inset-y-0 right-2 grid w-8 place-items-center text-ink-400 hover:text-ink-700">
                  {show[f.name] ? <EyeOff className="size-4" aria-hidden /> : <Eye className="size-4" aria-hidden />}
                </button>
              )}
            </div>
            {f.secret && f.source === "settings" && (
              <span className="mt-1 flex items-center gap-1.5 text-xs text-ink-600">
                <input type="checkbox" checked={clear.includes(f.name)} onChange={(e) => setClear((c) => (e.target.checked ? [...c, f.name] : c.filter((x) => x !== f.name)))} />
                {t("remove")}
              </span>
            )}
            <Err msg={errors[`fields.${f.name}`]} />
          </label>
        ))}
        <div className="rounded-xl bg-ink-50 p-3 text-xs">
          <p className="font-semibold text-ink-800">{t("webhook")}</p>
          <p className="mt-1 flex items-center gap-2 break-all font-mono text-ink-600">
            {p.webhook_url}
            <button
              type="button"
              onClick={() => {
                navigator.clipboard?.writeText(p.webhook_url);
                setCopied(true);
                window.setTimeout(() => setCopied(false), 1500);
              }}
              aria-label={t("copy")}
              className="grid size-7 shrink-0 place-items-center rounded-lg hover:bg-white"
            >
              {copied ? <Check className="size-4 text-emerald-600" aria-hidden /> : <Copy className="size-4" aria-hidden />}
            </button>
          </p>
        </div>
        <PasswordField value={pw} onChange={setPw} error={errors.current_password} />
        {error && <p className="text-sm text-red-600">{error}</p>}
        <button
          type="button"
          disabled={busy || !pw}
          onClick={async () => {
            if (await run("PUT", `/admin/settings/providers/${p.key}`, { fields: values, clear, current_password: pw })) {
              setPw("");
              setClear([]);
              setValues((v) => Object.fromEntries(Object.entries(v).map(([k, val]) => [k, p.fields.find((f) => f.name === k)?.secret ? "" : val])));
            }
          }}
          className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-brand-600 text-sm font-bold text-white hover:bg-brand-700 disabled:opacity-50"
        >
          {busy ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <Save className="size-4" aria-hidden />}
          {t("save")}
        </button>
      </div>
    </Card>
  );
}

function Unconnected({ p }: { p: Provider }) {
  const t = useTranslations("dashboard.admin.settings.payments");
  return (
    <Card title={PROVIDER[p.key] ?? p.key} icon={KeyRound} action={<Pill status="cancelled">{t("noApi")}</Pill>}>
      <p className="text-sm text-ink-600">{t("noApiText")}</p>
    </Card>
  );
}

// ---- Testimonials --------------------------------------------------------------------------------

function Testimonials({ data, onSaved }: { data: Data; onSaved: (d: Data) => void }) {
  const t = useTranslations("dashboard.admin.settings.testimonials");
  const [editing, setEditing] = useState<Testimonial | "new" | null>(null);
  const [confirm, setConfirm] = useState<Testimonial | null>(null);
  const { busy, run } = useSave(onSaved);
  const list = data.testimonials;

  return (
    <Card
      title={t("title")}
      icon={MessageSquareQuote}
      action={
        <button type="button" onClick={() => setEditing("new")} className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-brand-600 px-4 text-sm font-bold text-white hover:bg-brand-700">
          <Plus className="size-4" aria-hidden />
          {t("add")}
        </button>
      }
    >
      <p className="mb-4 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-900 ring-1 ring-amber-200">{t("rule")}</p>
      {list.length === 0 ? (
        <p className="py-8 text-center text-sm text-ink-500">{t("empty")}</p>
      ) : (
        <ul className="divide-y divide-ink-100">
          {list.map((x, i) => (
            <li key={x.id} className="flex flex-wrap items-start gap-x-4 gap-y-2 py-4">
              <div className="flex flex-col gap-1">
                <button type="button" disabled={busy || i === 0} onClick={() => run("POST", `/admin/testimonials/${x.id}/move`, { direction: "up" })} aria-label={t("up")} className="grid size-7 place-items-center rounded-lg text-ink-500 ring-1 ring-ink-200 hover:bg-ink-50 disabled:opacity-30">
                  <ArrowUp className="size-3.5" aria-hidden />
                </button>
                <button type="button" disabled={busy || i === list.length - 1} onClick={() => run("POST", `/admin/testimonials/${x.id}/move`, { direction: "down" })} aria-label={t("down")} className="grid size-7 place-items-center rounded-lg text-ink-500 ring-1 ring-ink-200 hover:bg-ink-50 disabled:opacity-30">
                  <ArrowDown className="size-3.5" aria-hidden />
                </button>
              </div>
              <div className="min-w-[14rem] flex-1">
                <p className="font-semibold text-ink-900">
                  {x.author_name} {x.author_role && <span className="font-normal text-ink-500">· {x.author_role}</span>}
                </p>
                <p className="mt-0.5 flex gap-0.5 text-amber-400" aria-label={t("stars", { n: x.rating })}>
                  {Array.from({ length: 5 }, (_, k) => (
                    <Star key={k} className={cn("size-3.5", k < x.rating ? "fill-current" : "text-ink-200")} aria-hidden />
                  ))}
                </p>
                <p className="mt-1 line-clamp-2 text-sm text-ink-600">“{x.quote_fr}”</p>
              </div>
              <div className="flex items-center gap-2">
                <label className="flex cursor-pointer items-center gap-2 text-xs font-semibold text-ink-700">
                  <input type="checkbox" role="switch" checked={x.is_approved} disabled={busy} onChange={(e) => run("PUT", `/admin/testimonials/${x.id}`, { is_approved: e.target.checked })} className="peer sr-only" />
                  <span className="relative h-6 w-11 shrink-0 rounded-full bg-ink-200 transition-colors after:absolute after:left-0.5 after:top-0.5 after:size-5 after:rounded-full after:bg-white after:shadow after:transition-transform peer-checked:bg-emerald-500 peer-checked:after:translate-x-5" aria-hidden />
                  {x.is_approved ? t("shown") : t("hidden")}
                </label>
                <button type="button" onClick={() => setEditing(x)} aria-label={t("edit")} className="grid size-9 place-items-center rounded-lg text-ink-600 ring-1 ring-ink-200 hover:bg-ink-50">
                  <Pencil className="size-4" aria-hidden />
                </button>
                <button type="button" onClick={() => setConfirm(x)} aria-label={t("delete")} className="grid size-9 place-items-center rounded-lg text-red-600 ring-1 ring-red-200 hover:bg-red-50">
                  <Trash2 className="size-4" aria-hidden />
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
      {editing && <TestimonialDialog item={editing === "new" ? null : editing} onClose={() => setEditing(null)} onSaved={(d) => (onSaved(d), setEditing(null))} />}
      {confirm && (
        <Dialog labelledBy="del-t" onClose={() => setConfirm(null)}>
          <div className="p-6">
            <h2 id="del-t" className="font-display text-lg font-extrabold text-ink-900">
              {t("confirmTitle")}
            </h2>
            <p className="mt-1 text-sm text-ink-600">{t("confirmText", { name: confirm.author_name })}</p>
            <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <button type="button" onClick={() => setConfirm(null)} className="h-11 rounded-xl px-5 text-sm font-semibold text-ink-700 ring-1 ring-ink-200">
                {t("cancel")}
              </button>
              <button type="button" disabled={busy} onClick={async () => (await run("DELETE", `/admin/testimonials/${confirm.id}`)) && setConfirm(null)} className="h-11 rounded-xl bg-red-600 px-5 text-sm font-bold text-white hover:bg-red-700">
                {t("delete")}
              </button>
            </div>
          </div>
        </Dialog>
      )}
    </Card>
  );
}

function TestimonialDialog({ item, onClose, onSaved }: { item: Testimonial | null; onClose: () => void; onSaved: (d: Data) => void }) {
  const t = useTranslations("dashboard.admin.settings.testimonials");
  const [f, setF] = useState({
    author_name: item?.author_name ?? "",
    author_role: item?.author_role ?? "",
    author_role_en: item?.author_role_en ?? "",
    quote_fr: item?.quote_fr ?? "",
    quote_en: item?.quote_en ?? "",
    rating: item?.rating ?? 5,
    is_approved: item?.is_approved ?? false,
  });
  const { busy, errors, error, run } = useSave(onSaved);
  const set = (k: keyof typeof f, v: string | number | boolean) => setF((s) => ({ ...s, [k]: v }));

  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [onClose]);

  return (
    <Dialog labelledBy="tm-title" onClose={onClose}>
      <form
        className="p-5 sm:p-7"
        onSubmit={(e) => {
          e.preventDefault();
          run(item ? "PUT" : "POST", item ? `/admin/testimonials/${item.id}` : "/admin/testimonials", f);
        }}
      >
        <div className="mb-4 flex items-start justify-between gap-3">
          <h2 id="tm-title" className="font-display text-xl font-extrabold text-ink-900">
            {item ? t("editTitle") : t("addTitle")}
          </h2>
          <button type="button" onClick={onClose} aria-label={t("cancel")} className="grid size-9 place-items-center rounded-full text-ink-500 hover:bg-ink-100">
            <X className="size-5" aria-hidden />
          </button>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block sm:col-span-2">
            <span className="mb-1 block text-sm font-semibold text-ink-800">{t("name")}</span>
            <input value={f.author_name} onChange={(e) => set("author_name", e.target.value)} maxLength={120} className={FIELD} required />
            <Err msg={errors.author_name} />
          </label>
          <label className="block">
            <span className="mb-1 block text-sm font-semibold text-ink-800">{t("role")}</span>
            <input value={f.author_role} onChange={(e) => set("author_role", e.target.value)} maxLength={120} className={FIELD} />
          </label>
          <label className="block">
            <span className="mb-1 block text-sm font-semibold text-ink-800">{t("roleEn")}</span>
            <input value={f.author_role_en} onChange={(e) => set("author_role_en", e.target.value)} maxLength={120} className={FIELD} />
          </label>
          <label className="block sm:col-span-2">
            <span className="mb-1 block text-sm font-semibold text-ink-800">{t("quoteFr")}</span>
            <textarea value={f.quote_fr} onChange={(e) => set("quote_fr", e.target.value)} maxLength={600} rows={3} className={cn(FIELD, "h-auto py-2.5")} required />
            <Err msg={errors.quote_fr} />
          </label>
          <label className="block sm:col-span-2">
            <span className="mb-1 block text-sm font-semibold text-ink-800">{t("quoteEn")}</span>
            <textarea value={f.quote_en} onChange={(e) => set("quote_en", e.target.value)} maxLength={600} rows={3} className={cn(FIELD, "h-auto py-2.5")} />
          </label>
          <div>
            <span className="mb-1 block text-sm font-semibold text-ink-800">{t("rating")}</span>
            <div className="flex gap-1" role="radiogroup" aria-label={t("rating")}>
              {[1, 2, 3, 4, 5].map((n) => (
                <button key={n} type="button" role="radio" aria-checked={f.rating === n} aria-label={t("stars", { n })} onClick={() => set("rating", n)} className="text-amber-400">
                  <Star className={cn("size-7", n <= f.rating ? "fill-current" : "text-ink-200")} aria-hidden />
                </button>
              ))}
            </div>
          </div>
          <label className="flex items-center gap-2 self-end pb-2 text-sm text-ink-700">
            <input type="checkbox" checked={f.is_approved} onChange={(e) => set("is_approved", e.target.checked)} className="size-4" />
            {t("approve")}
          </label>
        </div>
        <p className="mt-4 text-xs text-ink-500">{t("consent")}</p>
        {error && <p className="mt-3 text-sm text-red-600">{error}</p>}
        <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button type="button" onClick={onClose} className="h-11 rounded-xl px-5 text-sm font-semibold text-ink-700 ring-1 ring-ink-200">
            {t("cancel")}
          </button>
          <button type="submit" disabled={busy} className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-brand-600 px-6 text-sm font-bold text-white hover:bg-brand-700 disabled:opacity-50">
            {busy && <Loader2 className="size-4 animate-spin" aria-hidden />}
            {t("save")}
          </button>
        </div>
      </form>
    </Dialog>
  );
}

// ---- Content -------------------------------------------------------------------------------------

function Content({ data, onSaved }: { data: Data; onSaved: (d: Data) => void }) {
  const t = useTranslations("dashboard.admin.settings.content");
  const [url, setUrl] = useState(data.content.video_url ?? "");
  const { busy, errors, error, run } = useSave(onSaved);
  return (
    <Card title={t("title")} icon={Video} className="max-w-3xl">
      <p className="text-sm text-ink-600">{t("text")}</p>
      <label className="mt-4 block">
        <span className="mb-1 block text-sm font-semibold text-ink-800">{t("video")}</span>
        <input type="url" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://www.youtube.com/watch?v=…" className={FIELD} />
        <span className="mt-1 block text-xs text-ink-500">{t("videoHint")}</span>
        <Err msg={errors.video_url} />
      </label>
      {error && <p className="mt-3 text-sm text-red-600">{error}</p>}
      <button type="button" disabled={busy} onClick={() => run("PUT", "/admin/settings/content", { video_url: url.trim() || null })} className="mt-4 inline-flex h-11 items-center gap-2 rounded-xl bg-brand-600 px-6 text-sm font-bold text-white hover:bg-brand-700 disabled:opacity-50">
        {busy ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <Save className="size-4" aria-hidden />}
        {t("save")}
      </button>
    </Card>
  );
}
