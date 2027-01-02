"use client";

// Screen 17: profile. Mock 17 also shows 2FA, payment methods and country/city: not in the data model
// or the spec (section 13: mobile money only), so they are left out.
import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { useLocale, useTranslations } from "next-intl";
import {
  AlertTriangle,
  BellRing,
  Camera,
  Check,
  KeyRound,
  Loader2,
  Lock,
  Mail,
  TrendingUp,
  Megaphone,
  Save,
  ShieldCheck,
  Trash2,
  Upload,
  UserRound,
  type LucideIcon,
} from "lucide-react";
import { Link, useRouter } from "@/i18n/navigation";
import { Button, buttonClasses } from "@/components/ui/Button";
import { api, ApiError, setToken, upload } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { cn } from "@/lib/cn";
import { formatEventDate } from "@/lib/format";
import heroImage from "../../../public/images/event-hero-concert.jpg";

export type ProfileData = {
  name: string;
  email: string;
  phone: string | null;
  locale: "fr" | "en";
  avatar_url: string | null;
  email_verified: boolean;
  notification_prefs: { event_updates: boolean; promotions: boolean; sales_alerts?: boolean };
  password_changed_at: string | null;
  can_delete: boolean;
};
type Form = { name: string; email: string; phone: string; locale: "fr" | "en"; current_password: string };
export type Notice = { ok: boolean; text: string } | null;

const PHONE = /^\+?[0-9 ]{8,18}$/;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function firstErrors(e: unknown): Record<string, string> {
  if (e instanceof ApiError) return Object.fromEntries(Object.entries(e.errors).map(([k, v]) => [k, v[0]]));
  return {};
}

export function Profile() {
  const t = useTranslations("account.profile");
  const locale = useLocale();
  const { refresh } = useAuth();
  const [data, setData] = useState<ProfileData | null>(null);
  const [loadError, setLoadError] = useState(false);

  useEffect(() => {
    api<{ data: ProfileData }>("/me/profile", { locale })
      .then((r) => setData(r.data))
      .catch(() => setLoadError(true));
  }, [locale]);

  function updated(d: ProfileData) {
    setData(d);
    refresh();
  }

  return (
    <div className="space-y-6">
      <section className="relative isolate overflow-hidden rounded-2xl bg-brand-950 px-6 py-8 sm:px-8 sm:py-10">
        <Image src={heroImage} alt="" priority placeholder="blur" fill sizes="(min-width: 1024px) 900px, 100vw" className="-z-10 object-cover object-[70%_center]" />
        <div className="absolute inset-0 -z-10 bg-gradient-to-r from-brand-950 from-25% via-brand-950/75 to-brand-950/20" aria-hidden />
        <h1 className="font-display text-3xl font-extrabold tracking-tight text-white sm:text-4xl">{t("title")}</h1>
        <p className="mt-2 max-w-lg text-brand-100">{t("sub")}</p>
      </section>

      {loadError ? (
        <p className="rounded-2xl border border-red-100 bg-white p-6 text-center text-ink-700 shadow-sm">{t("error")}</p>
      ) : !data ? (
        <div className="flex justify-center rounded-2xl bg-white p-10 shadow-sm">
          <Loader2 className="size-6 animate-spin text-brand-500" aria-hidden />
        </div>
      ) : (
        <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
          <PersonalCard data={data} onSaved={updated} />
          <div className="space-y-6">
            <SecurityCard data={data} onSaved={updated} />
            <NotificationsCard data={data} onSaved={updated} />
            <DeleteCard data={data} />
          </div>
        </div>
      )}
    </div>
  );
}

export function Card({ icon: Icon, title, sub, children, className }: { icon: LucideIcon; title: string; sub?: string; children: React.ReactNode; className?: string }) {
  return (
    <section className={cn("rounded-2xl border border-ink-100 bg-white p-5 shadow-sm sm:p-6", className)}>
      <div className="flex items-start gap-3 border-b border-ink-100 pb-4">
        <Icon className="mt-0.5 size-6 shrink-0 text-brand-600" aria-hidden />
        <div>
          <h2 className="text-lg font-bold text-ink-900">{title}</h2>
          {sub && <p className="text-sm text-ink-500">{sub}</p>}
        </div>
      </div>
      <div className="pt-5">{children}</div>
    </section>
  );
}

export function NoticeLine({ notice }: { notice: Notice }) {
  if (!notice) return null;
  return (
    <p role="status" className={cn("flex items-start gap-2 rounded-lg px-3 py-2 text-sm", notice.ok ? "bg-emerald-50 text-emerald-700" : "bg-red-50 text-red-700")}>
      {notice.ok ? <Check className="mt-0.5 size-4 shrink-0" aria-hidden /> : <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden />}
      {notice.text}
    </p>
  );
}

export function inputCls(error?: string) {
  return cn(
    "h-11 w-full rounded-lg border bg-white px-3.5 text-sm text-ink-900 placeholder:text-ink-400 focus:outline-none focus:ring-4",
    error ? "border-red-400 focus:ring-red-100" : "border-ink-200 focus:border-brand-500 focus:ring-brand-100",
  );
}

export function Field({ label, error, hint, className, children }: { label: string; error?: string; hint?: string; className?: string; children: React.ReactNode }) {
  return (
    <label className={cn("block", className)}>
      <span className="mb-1.5 block text-sm font-semibold text-ink-800">{label}</span>
      {children}
      {error ? <span className="mt-1 block text-xs font-medium text-red-600">{error}</span> : hint ? <span className="mt-1 block text-xs text-ink-500">{hint}</span> : null}
    </label>
  );
}

// ---- Personal information + photo ---------------------------------------------------------------

export function PersonalCard({ data, onSaved }: { data: ProfileData; onSaved: (d: ProfileData) => void }) {
  const t = useTranslations("account.profile");
  const locale = useLocale();
  const initial = (): Form => ({ name: data.name, email: data.email, phone: data.phone ?? "", locale: data.locale, current_password: "" });
  const [form, setForm] = useState<Form>(initial);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<Notice>(null);
  const [photoBusy, setPhotoBusy] = useState(false);
  const [photoNotice, setPhotoNotice] = useState<Notice>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  function edit<K extends keyof Form>(key: K, value: Form[K]) {
    setForm((f) => ({ ...f, [key]: value }));
    setErrors((prev) => Object.fromEntries(Object.entries(prev).filter(([k]) => k !== key)));
  }

  const emailChanged = form.email.trim().toLowerCase() !== data.email.toLowerCase();
  const dirty = form.name !== data.name || emailChanged || form.phone !== (data.phone ?? "") || form.locale !== data.locale;
  const initials = data.name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]?.toUpperCase()).join("");

  async function save(e: React.FormEvent) {
    e.preventDefault();
    const err: Record<string, string> = {};
    if (form.name.trim().length < 2) err.name = t("errName");
    if (!EMAIL.test(form.email.trim())) err.email = t("errEmail");
    if (form.phone.trim() && !PHONE.test(form.phone.trim())) err.phone = t("errPhone");
    if (emailChanged && !form.current_password) err.current_password = t("errCurrent");
    setErrors(err);
    setNotice(null);
    if (Object.keys(err).length) return;
    setBusy(true);
    try {
      const r = await api<{ message: string; data: ProfileData }>("/me/profile", {
        method: "PATCH",
        locale,
        body: { name: form.name.trim(), email: form.email.trim(), phone: form.phone.trim() || null, locale: form.locale, current_password: emailChanged ? form.current_password : null },
      });
      onSaved(r.data);
      setForm({ name: r.data.name, email: r.data.email, phone: r.data.phone ?? "", locale: r.data.locale, current_password: "" });
      setNotice({ ok: true, text: r.message });
    } catch (e) {
      setErrors(firstErrors(e));
      setNotice({ ok: false, text: e instanceof ApiError ? e.message : t("error") });
    } finally {
      setBusy(false);
    }
  }

  async function pickPhoto(file: File | undefined) {
    if (!file) return;
    setPhotoBusy(true);
    setPhotoNotice(null);
    try {
      const r = await upload<{ message: string; data: ProfileData }>("/me/avatar", file, { locale });
      onSaved(r.data);
      setPhotoNotice({ ok: true, text: r.message });
    } catch (e) {
      setPhotoNotice({ ok: false, text: e instanceof ApiError ? e.message : t("error") });
    } finally {
      setPhotoBusy(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  async function removePhoto() {
    setPhotoBusy(true);
    try {
      const r = await api<{ message: string; data: ProfileData }>("/me/avatar", { method: "DELETE", locale });
      onSaved(r.data);
      setPhotoNotice({ ok: true, text: r.message });
    } catch {
      setPhotoNotice({ ok: false, text: t("error") });
    } finally {
      setPhotoBusy(false);
    }
  }

  return (
    <Card icon={UserRound} title={t("personal")}>
      <form onSubmit={save} noValidate className="space-y-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={t("name")} error={errors.name} className="sm:col-span-2">
            <input value={form.name} onChange={(e) => edit("name", e.target.value)} autoComplete="name" maxLength={120} className={inputCls(errors.name)} />
          </Field>
          <Field label={t("email")} error={errors.email} hint={!data.email_verified && !emailChanged ? t("unverified") : undefined}>
            <input type="email" value={form.email} onChange={(e) => edit("email", e.target.value)} autoComplete="email" className={inputCls(errors.email)} />
          </Field>
          <Field label={t("phone")} error={errors.phone} hint={t("phoneHint")}>
            <input type="tel" value={form.phone} onChange={(e) => edit("phone", e.target.value)} autoComplete="tel" placeholder="+227 90 12 34 56" className={inputCls(errors.phone)} />
          </Field>
          {emailChanged && (
            <Field label={t("currentPassword")} error={errors.current_password} hint={t("emailChangeHint")} className="sm:col-span-2">
              <input type="password" value={form.current_password} onChange={(e) => edit("current_password", e.target.value)} autoComplete="current-password" className={inputCls(errors.current_password)} />
            </Field>
          )}
          <Field label={t("locale")} error={errors.locale} className="sm:col-span-2">
            <select value={form.locale} onChange={(e) => edit("locale", e.target.value as "fr" | "en")} className={inputCls(errors.locale)}>
              <option value="fr">{t("fr")}</option>
              <option value="en">{t("en")}</option>
            </select>
          </Field>
        </div>

        <div>
          <p className="mb-2 text-sm font-semibold text-ink-800">{t("photo")}</p>
          <div className="flex flex-wrap items-center gap-5 rounded-xl border border-ink-100 bg-ink-50/50 p-4">
            <div className="relative">
              <span className="relative flex size-24 items-center justify-center overflow-hidden rounded-full bg-gradient-to-br from-brand-500 to-fuchsia-500 text-2xl font-bold text-white ring-4 ring-white">
                {data.avatar_url ? <Image src={data.avatar_url} alt="" fill sizes="96px" className="object-cover" unoptimized /> : initials}
              </span>
              <span className="absolute -bottom-0.5 -right-0.5 flex size-8 items-center justify-center rounded-full bg-brand-600 text-white ring-2 ring-white">
                <Camera className="size-4" aria-hidden />
              </span>
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm text-ink-600">{t("photoHint")}</p>
              <div className="mt-3 flex flex-wrap gap-2">
                <button type="button" onClick={() => fileRef.current?.click()} disabled={photoBusy} className={buttonClasses("outline", "sm", "bg-white")}>
                  {photoBusy ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <Upload className="size-4" aria-hidden />}
                  {data.avatar_url ? t("change") : t("choose")}
                </button>
                {data.avatar_url && (
                  <button type="button" onClick={removePhoto} disabled={photoBusy} className={buttonClasses("ghost", "sm", "text-red-600 hover:bg-red-50")}>
                    <Trash2 className="size-4" aria-hidden />
                    {t("remove")}
                  </button>
                )}
              </div>
              <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" tabIndex={-1} onChange={(e) => pickPhoto(e.target.files?.[0])} />
              {photoNotice && <div className="mt-3"><NoticeLine notice={photoNotice} /></div>}
            </div>
          </div>
        </div>

        <NoticeLine notice={notice} />
        <div className="flex flex-col gap-3 sm:flex-row">
          <Button type="submit" size="lg" disabled={busy || !dirty} className="sm:flex-1">
            {busy ? <Loader2 className="size-5 animate-spin" aria-hidden /> : <Save className="size-5" aria-hidden />}
            {busy ? t("saving") : t("save")}
          </Button>
          <Button type="button" variant="outline" size="lg" disabled={busy || !dirty} onClick={() => { setForm(initial()); setErrors({}); setNotice(null); }}>
            {t("discard")}
          </Button>
        </div>
      </form>
    </Card>
  );
}

// ---- Password ----------------------------------------------------------------------------------

export function SecurityCard({ data, onSaved }: { data: ProfileData; onSaved: (d: ProfileData) => void }) {
  const t = useTranslations("account.profile");
  const locale = useLocale();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ current_password: "", password: "", password_confirmation: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<Notice>(null);

  function edit(key: keyof typeof form, value: string) {
    setForm((f) => ({ ...f, [key]: value }));
    setErrors((prev) => Object.fromEntries(Object.entries(prev).filter(([k]) => k !== key)));
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const err: Record<string, string> = {};
    if (!form.current_password) err.current_password = t("errCurrent");
    if (form.password.length < 8) err.password = t("errNew");
    else if (form.password !== form.password_confirmation) err.password_confirmation = t("errConfirm");
    setErrors(err);
    setNotice(null);
    if (Object.keys(err).length) return;
    setBusy(true);
    try {
      const r = await api<{ message: string; data: ProfileData }>("/me/password", { method: "PUT", locale, body: form });
      onSaved(r.data);
      setForm({ current_password: "", password: "", password_confirmation: "" });
      setOpen(false);
      setNotice({ ok: true, text: r.message });
    } catch (e) {
      setErrors(firstErrors(e));
      if (!(e instanceof ApiError && e.status === 422)) setNotice({ ok: false, text: e instanceof ApiError ? e.message : t("error") });
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card icon={ShieldCheck} title={t("security")}>
      <div className="flex items-start gap-3">
        <Lock className="mt-0.5 size-5 shrink-0 text-brand-600" aria-hidden />
        <div className="min-w-0 flex-1">
          <p className="font-semibold text-ink-900">{t("password")}</p>
          <p className="text-xs text-ink-500">
            {data.password_changed_at ? t("lastChanged", { date: formatEventDate(data.password_changed_at, locale, false) }) : t("neverChanged")}
          </p>
          {!open && (
            <button type="button" onClick={() => { setOpen(true); setNotice(null); }} className={buttonClasses("outline", "sm", "mt-3")}>
              <KeyRound className="size-4" aria-hidden />
              {t("changePassword")}
            </button>
          )}
        </div>
      </div>
      {open && (
        <form onSubmit={submit} noValidate className="mt-4 space-y-3 rounded-xl bg-ink-50/60 p-4">
          <Field label={t("currentPassword")} error={errors.current_password}>
            <input type="password" value={form.current_password} onChange={(e) => edit("current_password", e.target.value)} autoComplete="current-password" className={inputCls(errors.current_password)} />
          </Field>
          <Field label={t("newPassword")} error={errors.password} hint={t("passwordHint")}>
            <input type="password" value={form.password} onChange={(e) => edit("password", e.target.value)} autoComplete="new-password" className={inputCls(errors.password)} />
          </Field>
          <Field label={t("confirmPassword")} error={errors.password_confirmation}>
            <input type="password" value={form.password_confirmation} onChange={(e) => edit("password_confirmation", e.target.value)} autoComplete="new-password" className={inputCls(errors.password_confirmation)} />
          </Field>
          <div className="flex gap-2 pt-1">
            <Button type="submit" size="sm" disabled={busy}>
              {busy && <Loader2 className="size-4 animate-spin" aria-hidden />}
              {t("updatePassword")}
            </Button>
            <Button type="button" variant="ghost" size="sm" disabled={busy} onClick={() => { setOpen(false); setErrors({}); }}>{t("cancel")}</Button>
          </div>
        </form>
      )}
      {notice && <div className="mt-4"><NoticeLine notice={notice} /></div>}
    </Card>
  );
}

// ---- E-mail preferences ------------------------------------------------------------------------

function Toggle({ checked, onChange, disabled, label }: { checked: boolean; onChange?: (v: boolean) => void; disabled?: boolean; label: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange?.(!checked)}
      className={cn("relative h-6 w-11 shrink-0 rounded-full transition-colors disabled:cursor-not-allowed", checked ? "bg-brand-600" : "bg-ink-200", disabled && "opacity-60")}
    >
      <span className={cn("absolute top-0.5 size-5 rounded-full bg-white shadow transition-all", checked ? "left-[22px]" : "left-0.5")} />
    </button>
  );
}

type PrefKey = "event_updates" | "promotions" | "sales_alerts";

export function NotificationsCard({ data, onSaved }: { data: ProfileData; onSaved: (d: ProfileData) => void }) {
  const t = useTranslations("account.profile");
  const locale = useLocale();
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<Notice>(null);

  const { user } = useAuth();
  const organizer = user?.role === "organizer";

  async function set(key: PrefKey, value: boolean) {
    setBusy(true);
    setNotice(null);
    try {
      const r = await api<{ message: string; data: ProfileData }>("/me/notifications", { method: "PATCH", locale, body: { ...data.notification_prefs, [key]: value } });
      onSaved(r.data);
      setNotice({ ok: true, text: r.message });
    } catch {
      setNotice({ ok: false, text: t("error") });
    } finally {
      setBusy(false);
    }
  }

  const rows: { icon: LucideIcon; label: string; hint?: string; checked: boolean; key?: PrefKey }[] = [
    ...(organizer ? [{ icon: TrendingUp, label: t("notifSales"), hint: t("notifSalesHint"), checked: data.notification_prefs.sales_alerts ?? true, key: "sales_alerts" as const }] : []),
    { icon: Mail, label: t("notifBooking"), hint: t("notifBookingHint"), checked: true },
    { icon: BellRing, label: t("notifUpdates"), checked: data.notification_prefs.event_updates, key: "event_updates" },
    { icon: Megaphone, label: t("notifPromos"), checked: data.notification_prefs.promotions, key: "promotions" },
  ];

  return (
    <Card icon={BellRing} title={t("notif")} sub={t("notifSub")}>
      <ul className="divide-y divide-ink-100">
        {rows.map((r) => (
          <li key={r.label} className="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
            <r.icon className="size-5 shrink-0 text-brand-600" aria-hidden />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-ink-900">{r.label}</p>
              {r.hint && <p className="text-xs text-ink-500">{r.hint}</p>}
            </div>
            <Toggle label={r.label} checked={r.checked} disabled={!r.key || busy} onChange={r.key ? (v) => set(r.key!, v) : undefined} />
          </li>
        ))}
      </ul>
      {notice && <div className="mt-4"><NoticeLine notice={notice} /></div>}
    </Card>
  );
}

// ---- Delete account ----------------------------------------------------------------------------

function DeleteCard({ data }: { data: ProfileData }) {
  const t = useTranslations("account.profile");
  const locale = useLocale();
  const router = useRouter();
  const { refresh } = useAuth();
  const [open, setOpen] = useState(false);
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function remove(e: React.FormEvent) {
    e.preventDefault();
    if (!password) return setError(t("errCurrent"));
    if (!window.confirm(t("deleteSure"))) return;
    setBusy(true);
    setError("");
    try {
      await api("/me", { method: "DELETE", locale, body: { password } });
      setToken(null);
      await refresh();
      router.replace("/");
    } catch (e) {
      setError(e instanceof ApiError ? (e.errors.password?.[0] ?? e.message) : t("error"));
      setBusy(false);
    }
  }

  return (
    <Card icon={Trash2} title={t("deleteTitle")} className="border-red-100">
      {!data.can_delete ? (
        <div className="space-y-3">
          <p className="text-sm text-ink-600">{t("deleteOrganizer")}</p>
          <Link href="/contact?subject=support#contact-form" className={buttonClasses("outline", "sm")}>{t("contactSupport")}</Link>
        </div>
      ) : (
        <>
          <p className="text-sm text-ink-600">{t("deleteText")}</p>
          {!open ? (
            <button type="button" onClick={() => setOpen(true)} className={buttonClasses("outline", "md", "mt-4 border-red-300 text-red-600 hover:bg-red-50")}>
              <Trash2 className="size-4" aria-hidden />
              {t("deleteBtn")}
            </button>
          ) : (
            <form onSubmit={remove} noValidate className="mt-4 space-y-3">
              <Field label={t("deleteConfirm")} error={error}>
                <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" className={inputCls(error)} />
              </Field>
              <div className="flex gap-2">
                <Button type="submit" size="sm" disabled={busy} className="bg-red-600 hover:bg-red-700">
                  {busy && <Loader2 className="size-4 animate-spin" aria-hidden />}
                  {t("deleteBtn")}
                </Button>
                <Button type="button" variant="ghost" size="sm" disabled={busy} onClick={() => { setOpen(false); setError(""); setPassword(""); }}>{t("cancel")}</Button>
              </div>
            </form>
          )}
        </>
      )}
    </Card>
  );
}
