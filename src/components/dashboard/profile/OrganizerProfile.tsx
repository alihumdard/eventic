"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { useLocale, useTranslations } from "next-intl";
import {
  BadgeCheck,
  Bell,
  Building2,
  CalendarDays,
  Check,
  ChevronRight,
  Circle,
  Clock3,
  Home,
  Loader2,
  Lock,
  Mail,
  MapPin,
  Percent,
  Phone,
  ReceiptText,
  Save,
  ShieldCheck,
  Ticket,
  Trash2,
  Upload,
  UserRound,
  Wallet,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { Button, buttonClasses } from "@/components/ui/Button";
import { ApiError, api, upload } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { cn } from "@/lib/cn";
import { formatFcfa } from "@/lib/format";
import { Card, Field, NoticeLine, NotificationsCard, PersonalCard, SecurityCard, firstErrors, inputCls } from "@/components/account/Profile";
import type { Notice, ProfileData } from "@/components/account/Profile";
import { DashboardShell } from "../DashboardShell";

const METHODS = ["wave", "airtel", "nita", "amana", "bank"] as const;
type Method = (typeof METHODS)[number];
type CheckKey = "personal" | "avatar" | "organization" | "logo" | "email" | "payout";
type Org = {
  id: number;
  name: string;
  slug: string;
  email: string | null;
  phone: string | null;
  city: string | null;
  description: string | null;
  logo_url: string | null;
  status: "pending" | "verified" | "suspended" | string;
  verified_at: string | null;
  commission_rate: number;
  member_since: string;
  payout: { method: Method | null; account: string | null; name: string | null };
  stats: { events: number; published: number; tickets: number; revenue: number };
  checks: Record<CheckKey, boolean>;
  completion: number;
};
const TABS = ["organization", "personal", "payout", "security", "preferences"] as const;
type Tab = (typeof TABS)[number];
const TAB_ICON: Record<Tab, LucideIcon> = { organization: Building2, personal: UserRound, payout: Wallet, security: ShieldCheck, preferences: Bell };
const CHECK_TAB: Record<CheckKey, Tab> = { personal: "personal", avatar: "personal", organization: "organization", logo: "organization", email: "personal", payout: "payout" };
const PHONE = /^\+?[0-9 ]{8,18}$/;

/** Screen 32: organizer profile: organization, personal details, payout account, security, preferences. */
export function OrganizerProfile() {
  return (
    <DashboardShell role="organizer">
      <ProfileBody />
    </DashboardShell>
  );
}

function ProfileBody() {
  const t = useTranslations("dashboard.profile");
  const td = useTranslations("dashboard");
  const locale = useLocale();
  const { refresh } = useAuth();
  const [org, setOrg] = useState<Org | null>(null);
  const [me, setMe] = useState<ProfileData | null>(null);
  const [error, setError] = useState(false);
  const [tab, setTab] = useState<Tab>("organization");
  const tabsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const h = window.location.hash.slice(1) as Tab;
    if (TABS.includes(h)) setTab(h);
  }, []);

  useEffect(() => {
    Promise.all([api<{ data: Org }>("/organizer/profile", { locale }), api<{ data: ProfileData }>("/me/profile", { locale })])
      .then(([o, m]) => {
        setOrg(o.data);
        setMe(m.data);
      })
      .catch(() => setError(true));
  }, [locale]);

  const reloadOrg = () => api<{ data: Org }>("/organizer/profile", { locale }).then((o) => setOrg(o.data)).catch(() => {});
  const meSaved = (d: ProfileData) => {
    setMe(d);
    refresh();
    reloadOrg();
  };
  const go = (next: Tab) => {
    setTab(next);
    history.replaceState(null, "", `#${next}`);
    tabsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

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
        <h1 className="font-display text-[26px] font-extrabold leading-tight sm:text-4xl">
          {t("titleA")} <span className="text-fuchsia-300">{t("titleB")}</span>
        </h1>
        <p className="mt-1.5 max-w-xl text-sm text-white/85 sm:text-base">{t("sub")}</p>
      </section>

      {error ? (
        <p className="rounded-2xl border border-red-100 bg-white p-6 text-center text-ink-700 shadow-sm">{t("error")}</p>
      ) : !org || !me ? (
        <div className="flex justify-center rounded-2xl bg-white p-10 shadow-sm">
          <Loader2 className="size-6 animate-spin text-brand-500" aria-hidden />
        </div>
      ) : (
        <>
          <Header org={org} me={me} />

          <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_20rem]">
            <div className="min-w-0 space-y-4" ref={tabsRef}>
              <div role="tablist" aria-label={t("tabsLabel")} className="flex gap-1 overflow-x-auto rounded-2xl bg-white p-1.5 shadow-sm ring-1 ring-ink-100 [scrollbar-width:none]">
                {TABS.map((k) => {
                  const Icon = TAB_ICON[k];
                  return (
                    <button
                      key={k}
                      type="button"
                      role="tab"
                      aria-selected={tab === k}
                      onClick={() => go(k)}
                      className={cn(
                        "flex h-10 shrink-0 items-center gap-2 rounded-xl px-3.5 text-sm font-semibold whitespace-nowrap transition-colors sm:flex-1 sm:justify-center",
                        tab === k ? "bg-brand-600 text-white shadow-sm" : "text-ink-600 hover:bg-brand-50 hover:text-brand-700",
                      )}
                    >
                      <Icon className="size-4" aria-hidden />
                      {t(`tabs.${k}`)}
                    </button>
                  );
                })}
              </div>

              <div role="tabpanel">
                {tab === "organization" && <OrganizationCard org={org} onSaved={setOrg} />}
                {tab === "personal" && <PersonalCard data={me} onSaved={meSaved} />}
                {tab === "payout" && <PayoutCard org={org} onSaved={setOrg} />}
                {tab === "security" && <SecurityCard data={me} onSaved={meSaved} />}
                {tab === "preferences" && <NotificationsCard data={me} onSaved={meSaved} />}
              </div>
            </div>

            <aside className="space-y-6">
              <Completion org={org} onPick={(k) => go(CHECK_TAB[k])} />
              <Verification org={org} me={me} />
              <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-ink-100">
                <h2 className="mb-3 font-display text-base font-extrabold text-ink-900">{t("quick.title")}</h2>
                <div className="space-y-2">
                  <QuickLink onClick={() => go("organization")} icon={Building2} label={t("quick.organization")} />
                  <QuickLink onClick={() => go("payout")} icon={Wallet} label={t("quick.payout")} />
                  <QuickLink onClick={() => go("security")} icon={Lock} label={t("quick.password")} />
                  <QuickLink href="/organizer/payouts" icon={ReceiptText} label={t("quick.earnings")} />
                </div>
              </section>
            </aside>
          </div>
        </>
      )}
    </div>
  );
}

function QuickLink({ icon: Icon, label, onClick, href }: { icon: LucideIcon; label: string; onClick?: () => void; href?: string }) {
  const cls = "flex w-full items-center justify-between gap-3 rounded-xl px-3.5 py-2.5 text-left text-sm font-semibold text-ink-800 ring-1 ring-ink-200 transition-colors hover:bg-brand-50 hover:text-brand-700";
  const inner = (
    <>
      {label}
      <Icon className="size-4 shrink-0 text-brand-600" aria-hidden />
    </>
  );
  return href ? (
    <Link href={href} className={cls}>
      {inner}
    </Link>
  ) : (
    <button type="button" onClick={onClick} className={cls}>
      {inner}
    </button>
  );
}

function Badge({ ok, children }: { ok: boolean | "wait"; children: React.ReactNode }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ring-1",
        ok === true ? "bg-emerald-50 text-emerald-700 ring-emerald-200" : ok === "wait" ? "bg-amber-50 text-amber-700 ring-amber-200" : "bg-ink-50 text-ink-600 ring-ink-200",
      )}
    >
      {ok === true ? <BadgeCheck className="size-3.5" aria-hidden /> : ok === "wait" ? <Clock3 className="size-3.5" aria-hidden /> : <Circle className="size-3.5" aria-hidden />}
      {children}
    </span>
  );
}

function Header({ org, me }: { org: Org; me: ProfileData }) {
  const t = useTranslations("dashboard.profile");
  const locale = useLocale();
  const verified = org.status === "verified";
  const initials = org.name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]?.toUpperCase()).join("");
  const stats: { icon: LucideIcon; value: string; label: string }[] = [
    { icon: CalendarDays, value: org.stats.events.toLocaleString(locale === "en" ? "en-US" : "fr-FR"), label: t("stats.events", { count: org.stats.events }) },
    { icon: Ticket, value: org.stats.tickets.toLocaleString(locale === "en" ? "en-US" : "fr-FR"), label: t("stats.tickets") },
    { icon: ReceiptText, value: formatFcfa(org.stats.revenue, locale), label: t("stats.revenue") },
    { icon: Percent, value: `${org.commission_rate} %`, label: t("stats.commission") },
  ];

  return (
    <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-ink-100 sm:p-6">
      <div className="flex flex-col gap-6 2xl:flex-row 2xl:items-center">
        <div className="flex min-w-0 flex-1 flex-col gap-4 sm:flex-row sm:items-center">
          <span className="relative grid size-24 shrink-0 place-items-center overflow-hidden rounded-2xl bg-gradient-to-br from-brand-500 to-fuchsia-500 text-2xl font-bold text-white ring-4 ring-brand-50">
            {org.logo_url ? <Image src={org.logo_url} alt="" fill sizes="96px" className="object-cover" unoptimized /> : initials}
          </span>
          <div className="min-w-0">
            <h2 className="flex items-start gap-2 font-display text-xl font-extrabold leading-tight text-ink-900 sm:text-2xl">
              <span className="min-w-0 break-words">{org.name}</span>
              {verified && <BadgeCheck className="size-6 shrink-0 text-brand-600" aria-label={t("verified")} />}
            </h2>
            <p className="text-sm text-ink-500">{t("by", { name: me.name })}</p>
            {org.description && <p className="mt-2 line-clamp-2 max-w-2xl text-sm text-ink-700">{org.description}</p>}
            <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-ink-600">
              {org.city && (
                <li className="flex items-center gap-1.5">
                  <MapPin className="size-3.5 text-brand-600" aria-hidden />
                  {org.city}
                </li>
              )}
              {org.email && (
                <li className="flex items-center gap-1.5">
                  <Mail className="size-3.5 text-brand-600" aria-hidden />
                  {org.email}
                </li>
              )}
              {org.phone && (
                <li className="flex items-center gap-1.5">
                  <Phone className="size-3.5 text-brand-600" aria-hidden />
                  {org.phone}
                </li>
              )}
            </ul>
            <div className="mt-3 flex flex-wrap gap-2">
              <Badge ok={verified ? true : org.status === "pending" ? "wait" : false}>{t(`status.${verified ? "verified" : org.status === "pending" ? "pending" : "other"}`)}</Badge>
              <Badge ok={me.email_verified}>{me.email_verified ? t("emailVerified") : t("emailUnverified")}</Badge>
            </div>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 2xl:w-[34rem] 2xl:shrink-0">
          {stats.map((s) => (
            <div key={s.label} className="rounded-xl bg-brand-50/60 p-3 text-center ring-1 ring-brand-100">
              <s.icon className="mx-auto size-5 text-brand-600" aria-hidden />
              <p className="mt-1 truncate font-display text-base font-extrabold tabular-nums text-ink-900">{s.value}</p>
              <p className="text-[11px] leading-tight text-ink-500">{s.label}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function Completion({ org, onPick }: { org: Org; onPick: (k: CheckKey) => void }) {
  const t = useTranslations("dashboard.profile");
  return (
    <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-ink-100">
      <div className="flex items-center justify-between gap-3">
        <h2 className="font-display text-base font-extrabold text-ink-900">{t("completion.title")}</h2>
        <span className="font-display text-lg font-extrabold tabular-nums text-brand-700">{org.completion} %</span>
      </div>
      <div className="mt-3 h-2 overflow-hidden rounded-full bg-ink-100" role="progressbar" aria-valuenow={org.completion} aria-valuemin={0} aria-valuemax={100} aria-label={t("completion.title")}>
        <span className="block h-full rounded-full bg-brand-600 transition-all" style={{ width: `${org.completion}%` }} />
      </div>
      <ul className="mt-4 space-y-1">
        {(Object.keys(org.checks) as CheckKey[]).map((k) => (
          <li key={k}>
            <button type="button" onClick={() => onPick(k)} className="flex w-full items-center gap-2.5 rounded-lg px-1.5 py-1.5 text-left text-sm hover:bg-ink-50">
              {org.checks[k] ? (
                <span className="grid size-5 shrink-0 place-items-center rounded-full bg-emerald-500 text-white">
                  <Check className="size-3.5" aria-hidden />
                </span>
              ) : (
                <Circle className="size-5 shrink-0 text-ink-300" aria-hidden />
              )}
              <span className={org.checks[k] ? "text-ink-700" : "font-semibold text-ink-900"}>{t(`completion.${k}`)}</span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}

function Verification({ org, me }: { org: Org; me: ProfileData }) {
  const t = useTranslations("dashboard.profile");
  const verified = org.status === "verified";
  return (
    <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-ink-100">
      <h2 className="mb-3 flex items-center gap-2 font-display text-base font-extrabold text-ink-900">
        <ShieldCheck className="size-5 text-brand-600" aria-hidden />
        {t("verification.title")}
      </h2>
      <ul className="divide-y divide-ink-100 text-sm">
        <li className="flex items-center justify-between gap-3 py-2.5">
          <span className="flex items-center gap-2 text-ink-700">
            <Building2 className="size-4 text-brand-600" aria-hidden />
            {t("verification.organizer")}
          </span>
          <Badge ok={verified ? true : org.status === "pending" ? "wait" : false}>{t(`status.short.${verified ? "verified" : org.status === "pending" ? "pending" : "other"}`)}</Badge>
        </li>
        <li className="flex items-center justify-between gap-3 py-2.5">
          <span className="flex items-center gap-2 text-ink-700">
            <Mail className="size-4 text-brand-600" aria-hidden />
            {t("verification.email")}
          </span>
          <Badge ok={me.email_verified}>{t(`status.short.${me.email_verified ? "verified" : "no"}`)}</Badge>
        </li>
      </ul>
      <p className="mt-2 text-xs text-ink-500">{verified ? t("verification.okNote") : t("verification.pendingNote")}</p>
    </section>
  );
}

function OrganizationCard({ org, onSaved }: { org: Org; onSaved: (o: Org) => void }) {
  const t = useTranslations("dashboard.profile");
  const locale = useLocale();
  const initial = () => ({ name: org.name, email: org.email ?? "", phone: org.phone ?? "", city: org.city ?? "", description: org.description ?? "" });
  const [form, setForm] = useState(initial);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<Notice>(null);
  const [logoBusy, setLogoBusy] = useState(false);
  const [logoNotice, setLogoNotice] = useState<Notice>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const edit = (k: keyof ReturnType<typeof initial>, v: string) => {
    setForm((f) => ({ ...f, [k]: v }));
    setErrors((e) => Object.fromEntries(Object.entries(e).filter(([x]) => x !== k)));
  };
  const base = initial();
  const dirty = (Object.keys(form) as (keyof typeof form)[]).some((k) => form[k] !== base[k]);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    const err: Record<string, string> = {};
    if (form.name.trim().length < 2) err.name = t("org.errName");
    if (form.phone.trim() && !PHONE.test(form.phone.trim())) err.phone = t("org.errPhone");
    if (form.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) err.email = t("org.errEmail");
    setErrors(err);
    setNotice(null);
    if (Object.keys(err).length) return;
    setBusy(true);
    try {
      const r = await api<{ message: string; data: Org }>("/organizer/profile", { method: "PATCH", locale, body: form });
      onSaved(r.data);
      setNotice({ ok: true, text: r.message });
    } catch (e) {
      setErrors(firstErrors(e));
      setNotice({ ok: false, text: e instanceof ApiError ? e.message : t("error") });
    } finally {
      setBusy(false);
    }
  }

  async function pickLogo(file: File | undefined) {
    if (!file) return;
    setLogoBusy(true);
    setLogoNotice(null);
    try {
      const r = await upload<{ message: string; data: Org }>("/organizer/logo", file, { locale });
      onSaved(r.data);
      setLogoNotice({ ok: true, text: r.message });
    } catch (e) {
      setLogoNotice({ ok: false, text: e instanceof ApiError ? e.message : t("error") });
    } finally {
      setLogoBusy(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  async function removeLogo() {
    setLogoBusy(true);
    try {
      const r = await api<{ message: string; data: Org }>("/organizer/logo", { method: "DELETE", locale });
      onSaved(r.data);
      setLogoNotice({ ok: true, text: r.message });
    } catch {
      setLogoNotice({ ok: false, text: t("error") });
    } finally {
      setLogoBusy(false);
    }
  }

  return (
    <Card icon={Building2} title={t("org.title")} sub={t("org.sub")}>
      <form onSubmit={save} noValidate className="space-y-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={t("org.name")} error={errors.name} className="sm:col-span-2">
            <input value={form.name} onChange={(e) => edit("name", e.target.value)} maxLength={120} className={inputCls(errors.name)} />
          </Field>
          <Field label={t("org.email")} error={errors.email} hint={t("org.emailHint")}>
            <input type="email" value={form.email} onChange={(e) => edit("email", e.target.value)} className={inputCls(errors.email)} />
          </Field>
          <Field label={t("org.phone")} error={errors.phone}>
            <input type="tel" value={form.phone} onChange={(e) => edit("phone", e.target.value)} placeholder="+227 90 12 34 56" className={inputCls(errors.phone)} />
          </Field>
          <Field label={t("org.city")} error={errors.city} className="sm:col-span-2">
            <input value={form.city} onChange={(e) => edit("city", e.target.value)} maxLength={80} placeholder="Niamey" className={inputCls(errors.city)} />
          </Field>
          <Field label={t("org.description")} error={errors.description} hint={`${form.description.length} / 1000`} className="sm:col-span-2">
            <textarea value={form.description} onChange={(e) => edit("description", e.target.value)} maxLength={1000} rows={4} placeholder={t("org.descriptionPlaceholder")} className={cn(inputCls(errors.description), "h-auto py-3")} />
          </Field>
        </div>

        <div>
          <p className="mb-2 text-sm font-semibold text-ink-800">{t("org.logo")}</p>
          <div className="flex flex-wrap items-center gap-5 rounded-xl border border-ink-100 bg-ink-50/50 p-4">
            <span className="relative grid size-20 shrink-0 place-items-center overflow-hidden rounded-2xl bg-gradient-to-br from-brand-500 to-fuchsia-500 text-white">
              {org.logo_url ? <Image src={org.logo_url} alt="" fill sizes="80px" className="object-cover" unoptimized /> : <Building2 className="size-8" aria-hidden />}
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-sm text-ink-600">{t("org.logoHint")}</p>
              <div className="mt-3 flex flex-wrap gap-2">
                <button type="button" onClick={() => fileRef.current?.click()} disabled={logoBusy} className={buttonClasses("outline", "sm", "bg-white")}>
                  {logoBusy ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <Upload className="size-4" aria-hidden />}
                  {org.logo_url ? t("org.change") : t("org.choose")}
                </button>
                {org.logo_url && (
                  <button type="button" onClick={removeLogo} disabled={logoBusy} className={buttonClasses("ghost", "sm", "text-red-600 hover:bg-red-50")}>
                    <Trash2 className="size-4" aria-hidden />
                    {t("org.remove")}
                  </button>
                )}
              </div>
              <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" tabIndex={-1} onChange={(e) => pickLogo(e.target.files?.[0])} />
              {logoNotice && (
                <div className="mt-3">
                  <NoticeLine notice={logoNotice} />
                </div>
              )}
            </div>
          </div>
        </div>

        <NoticeLine notice={notice} />
        <div className="flex flex-col gap-3 sm:flex-row">
          <Button type="submit" size="lg" disabled={busy || !dirty} className="sm:flex-1">
            {busy ? <Loader2 className="size-5 animate-spin" aria-hidden /> : <Save className="size-5" aria-hidden />}
            {t("save")}
          </Button>
          <Button type="button" variant="outline" size="lg" disabled={busy || !dirty} onClick={() => { setForm(initial()); setErrors({}); setNotice(null); }}>
            {t("discard")}
          </Button>
        </div>
      </form>
    </Card>
  );
}

function PayoutCard({ org, onSaved }: { org: Org; onSaved: (o: Org) => void }) {
  const t = useTranslations("dashboard.profile");
  const tp = useTranslations("dashboard.payouts");
  const locale = useLocale();
  const [method, setMethod] = useState<Method>(org.payout.method ?? "wave");
  const [account, setAccount] = useState(org.payout.account ?? "");
  const [name, setName] = useState(org.payout.name ?? "");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<Notice>(null);
  const bank = method === "bank";

  async function save(e: React.FormEvent) {
    e.preventDefault();
    const err: Record<string, string> = {};
    if (!bank && !PHONE.test(account.trim())) err.account = t("payout.errPhone");
    if (bank && account.trim().length < 6) err.account = t("payout.errAccount");
    if (name.trim().length < 2) err.account_name = t("payout.errName");
    if (!password) err.current_password = t("payout.errPassword");
    setErrors(err);
    setNotice(null);
    if (Object.keys(err).length) return;
    setBusy(true);
    try {
      const r = await api<{ message: string; data: Org }>("/organizer/payout-account", { method: "PUT", locale, body: { method, account, account_name: name, current_password: password } });
      onSaved(r.data);
      setPassword("");
      setNotice({ ok: true, text: r.message });
    } catch (e) {
      setErrors(firstErrors(e));
      if (!(e instanceof ApiError && e.status === 422)) setNotice({ ok: false, text: e instanceof ApiError ? e.message : t("error") });
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card icon={Wallet} title={t("payout.title")} sub={t("payout.sub")}>
      {org.payout.method && org.payout.account && (
        <div className="mb-5 flex items-center gap-3 rounded-xl bg-brand-50/70 p-4 ring-1 ring-brand-100">
          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-white text-brand-600 ring-1 ring-brand-100">
            <Wallet className="size-5" aria-hidden />
          </span>
          <div className="min-w-0 text-sm">
            <p className="text-xs text-ink-500">{t("payout.current")}</p>
            <p className="truncate font-semibold text-ink-900">
              {tp(`methods.${org.payout.method}`)} · {org.payout.account}
            </p>
            <p className="truncate text-xs text-ink-600">{org.payout.name}</p>
          </div>
        </div>
      )}
      <form onSubmit={save} noValidate className="space-y-4">
        <fieldset>
          <legend className="mb-1.5 block text-sm font-semibold text-ink-800">{t("payout.method")}</legend>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
            {METHODS.map((m) => (
              <label
                key={m}
                className={cn(
                  "flex h-11 cursor-pointer items-center justify-center rounded-xl px-2 text-center text-xs font-semibold ring-1 transition-colors",
                  method === m ? "bg-brand-50 text-brand-700 ring-2 ring-brand-500" : "text-ink-700 ring-ink-200 hover:bg-ink-50",
                )}
              >
                <input type="radio" name="payout-method" value={m} checked={method === m} onChange={() => setMethod(m)} className="sr-only" />
                {tp(`methods.${m}`)}
              </label>
            ))}
          </div>
        </fieldset>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={bank ? tp("form.iban") : tp("form.phone")} error={errors.account}>
            <input value={account} onChange={(e) => setAccount(e.target.value)} inputMode={bank ? "text" : "tel"} placeholder={bank ? "NE… / RIB" : "+227 90 00 00 00"} className={inputCls(errors.account)} />
          </Field>
          <Field label={tp("form.name")} error={errors.account_name}>
            <input value={name} onChange={(e) => setName(e.target.value)} className={inputCls(errors.account_name)} />
          </Field>
          <Field label={t("payout.password")} error={errors.current_password} hint={t("payout.passwordHint")} className="sm:col-span-2">
            <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" className={inputCls(errors.current_password)} />
          </Field>
        </div>
        <p className="rounded-xl bg-ink-50 px-4 py-3 text-xs text-ink-600">{t("payout.note")}</p>
        <NoticeLine notice={notice} />
        <div className="flex flex-col gap-3 sm:flex-row">
          <Button type="submit" size="lg" disabled={busy} className="sm:flex-1">
            {busy ? <Loader2 className="size-5 animate-spin" aria-hidden /> : <Save className="size-5" aria-hidden />}
            {t("payout.save")}
          </Button>
          <Link href="/organizer/payouts" className={buttonClasses("outline", "lg")}>
            {t("payout.earnings")}
          </Link>
        </div>
      </form>
    </Card>
  );
}
