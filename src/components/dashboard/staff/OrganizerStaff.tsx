"use client";

import { useCallback, useEffect, useState } from "react";
import Image from "next/image";
import { useLocale, useTranslations } from "next-intl";
import {
  AlertTriangle,
  CalendarDays,
  Check,
  ChevronRight,
  Copy,
  Home,
  KeyRound,
  Loader2,
  Pencil,
  ScanLine,
  Store,
  Trash2,
  UserCheck,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { ApiError, api } from "@/lib/api";
import { cn } from "@/lib/cn";
import { formatFcfa } from "@/lib/format";
import { DashboardShell } from "../DashboardShell";
import { Dialog, FIELD, Stat, Tips, dateTime, initials } from "../list-ui";

type StaffRole = "box_office" | "gate";
type Staff = {
  id: number;
  name: string;
  email: string;
  phone: string | null;
  role: StaffRole;
  status: "active" | "suspended" | string;
  last_login_at: string | null;
  created_at: string;
  event_ids: number[];
  activity: { orders: number; amount: number; scans: number; valid_scans: number };
};
type EventOpt = { id: number; title: string; starts_at: string | null; status: string };
type Data = { data: Staff[]; stats: { total: number; box_office: number; gate: number; active: number }; events: EventOpt[] };
type Credentials = { name: string; email: string; password: string; fresh: boolean };

const ROLE_ICON: Record<StaffRole, LucideIcon> = { box_office: Store, gate: ScanLine };
const ROLE_STYLE: Record<StaffRole, string> = { box_office: "bg-brand-50 text-brand-700 ring-brand-200", gate: "bg-sky-50 text-sky-700 ring-sky-200" };

/** Screen N2: box office and gate staff of the organizer, and the events each one works on. */
export function OrganizerStaff() {
  return (
    <DashboardShell role="organizer">
      <StaffBody />
    </DashboardShell>
  );
}

function StaffBody() {
  const t = useTranslations("dashboard.staff");
  const td = useTranslations("dashboard");
  const locale = useLocale();
  const [data, setData] = useState<Data | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [editing, setEditing] = useState<Staff | "new" | null>(null);
  const [creds, setCreds] = useState<Credentials | null>(null);
  const [confirm, setConfirm] = useState<{ kind: "password" | "delete"; staff: Staff } | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      setData(await api<Data>("/organizer/staff", { locale }));
    } catch (err) {
      setError(err instanceof Error ? err.message : td("retry"));
    }
  }, [locale, td]);

  useEffect(() => {
    load();
  }, [load]);

  const s = data?.stats;
  const nf = (n: number) => n.toLocaleString(locale === "en" ? "en-US" : "fr-FR");
  const eventTitle = (id: number) => data?.events.find((e) => e.id === id)?.title;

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
            onClick={() => setEditing("new")}
            className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-white px-5 text-sm font-bold text-brand-700 shadow-sm transition-colors hover:bg-brand-50"
          >
            <UserPlus className="size-4" aria-hidden />
            {t("add")}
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
            <Check className="size-4 shrink-0" aria-hidden />
            {notice}
          </span>
          <button type="button" onClick={() => setNotice(null)} aria-label={t("close")}>
            <X className="size-4" aria-hidden />
          </button>
        </div>
      )}

      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <Stat icon={Users} tone="brand" value={s ? nf(s.total) : "—"} label={t("stats.total")} />
        <Stat icon={Store} tone="brand" value={s ? nf(s.box_office) : "—"} label={t("stats.boxOffice")} />
        <Stat icon={ScanLine} tone="emerald" value={s ? nf(s.gate) : "—"} label={t("stats.gate")} />
        <Stat icon={UserCheck} tone="amber" value={s ? nf(s.active) : "—"} label={t("stats.active")} />
      </div>

      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_20rem]">
        <section className="min-w-0 overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-ink-100">
          <div className="flex items-center justify-between gap-3 border-b border-ink-100 px-5 py-4">
            <h2 className="font-display text-base font-extrabold text-ink-900">{t("list")}</h2>
            <button type="button" onClick={() => setEditing("new")} className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-brand-600 px-3 text-xs font-bold text-white hover:bg-brand-700">
              <UserPlus className="size-4" aria-hidden />
              {t("add")}
            </button>
          </div>
          {!data ? (
            <div className="grid h-40 place-items-center">
              <Loader2 className="size-6 animate-spin text-brand-500" aria-hidden />
            </div>
          ) : data.data.length === 0 ? (
            <div className="px-5 py-12 text-center">
              <Users className="mx-auto size-10 text-brand-300" aria-hidden />
              <p className="mt-3 font-semibold text-ink-900">{t("emptyTitle")}</p>
              <p className="mx-auto mt-1 max-w-sm text-sm text-ink-500">{t("emptyText")}</p>
            </div>
          ) : (
            <ul className="divide-y divide-ink-100">
              {data.data.map((m) => {
                const Icon = ROLE_ICON[m.role];
                const active = m.status === "active";
                const login = m.last_login_at ? dateTime(m.last_login_at, locale) : null;
                return (
                  <li key={m.id} className={cn("flex flex-col gap-3 px-5 py-4 lg:flex-row lg:items-center", !active && "bg-ink-50/50")}>
                    <div className="flex min-w-0 flex-1 items-center gap-3">
                      <span className={cn("grid size-11 shrink-0 place-items-center rounded-full text-sm font-bold", active ? "bg-brand-100 text-brand-700" : "bg-ink-100 text-ink-500")} aria-hidden>
                        {initials(m.name)}
                      </span>
                      <div className="min-w-0">
                        <p className="flex flex-wrap items-center gap-2 font-semibold text-ink-900">
                          <span className="truncate">{m.name}</span>
                          {!active && <span className="rounded-full bg-red-50 px-2 py-0.5 text-[11px] font-semibold text-red-700 ring-1 ring-red-200">{t("suspended")}</span>}
                        </p>
                        <p className="truncate text-xs text-ink-500">
                          {m.email}
                          {m.phone && ` · ${m.phone}`}
                        </p>
                        <p className="mt-0.5 text-xs text-ink-400">{login ? t("lastLogin", { date: `${login.date} ${login.time}` }) : t("neverLogged")}</p>
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-sm lg:w-56 lg:shrink-0 lg:flex-col lg:items-start">
                      <span className={cn("inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ring-1", ROLE_STYLE[m.role])}>
                        <Icon className="size-3.5" aria-hidden />
                        {t(`roles.${m.role}`)}
                      </span>
                      <span className="flex items-center gap-1.5 whitespace-nowrap text-xs text-ink-600" title={m.event_ids.map(eventTitle).filter(Boolean).join("\n")}>
                        <CalendarDays className="size-3.5 text-brand-600" aria-hidden />
                        {t("events", { count: m.event_ids.length })}
                      </span>
                      <span className="text-xs text-ink-500">
                        {m.role === "box_office"
                          ? t("sold", { count: m.activity.orders, amount: formatFcfa(m.activity.amount, locale) })
                          : t("scanned", { count: m.activity.valid_scans })}
                      </span>
                    </div>
                    <div className="flex gap-1.5 lg:ml-2">
                      <IconBtn label={t("edit")} onClick={() => setEditing(m)} icon={Pencil} />
                      <IconBtn label={t("newPassword")} onClick={() => setConfirm({ kind: "password", staff: m })} icon={KeyRound} />
                      <IconBtn label={t("delete")} onClick={() => setConfirm({ kind: "delete", staff: m })} icon={Trash2} danger />
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <aside className="space-y-6">
          <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-ink-100">
            <h2 className="mb-3 font-display text-base font-extrabold text-ink-900">{t("rolesTitle")}</h2>
            <div className="space-y-3">
              {(["box_office", "gate"] as const).map((r) => {
                const Icon = ROLE_ICON[r];
                return (
                  <div key={r} className="flex gap-3 rounded-xl p-3 ring-1 ring-ink-100">
                    <span className={cn("grid size-9 shrink-0 place-items-center rounded-lg ring-1", ROLE_STYLE[r])}>
                      <Icon className="size-4" aria-hidden />
                    </span>
                    <div>
                      <p className="text-sm font-semibold text-ink-900">{t(`roles.${r}`)}</p>
                      <p className="text-xs text-ink-600">{t(`roleText.${r}`)}</p>
                    </div>
                  </div>
                );
              })}
            </div>
            <p className="mt-3 text-xs text-ink-500">{t("rolesNote")}</p>
          </section>
        </aside>
      </div>

      <Tips title={t("tips.title")} tips={[t("tips.a"), t("tips.b"), t("tips.c")]} />

      {editing && data && (
        <StaffDialog
          staff={editing === "new" ? null : editing}
          events={data.events}
          onClose={() => setEditing(null)}
          onDone={async (msg, created) => {
            setEditing(null);
            if (created) setCreds(created);
            else setNotice(msg);
            await load();
          }}
        />
      )}

      {confirm && (
        <ConfirmDialog
          kind={confirm.kind}
          staff={confirm.staff}
          onClose={() => setConfirm(null)}
          onDone={async (msg, password) => {
            setConfirm(null);
            if (password) setCreds({ name: confirm.staff.name, email: confirm.staff.email, password, fresh: false });
            else setNotice(msg);
            await load();
          }}
        />
      )}

      {creds && <CredentialsDialog creds={creds} onClose={() => setCreds(null)} />}
    </div>
  );
}

function IconBtn({ label, onClick, icon: Icon, danger }: { label: string; onClick: () => void; icon: LucideIcon; danger?: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      className={cn("grid size-9 place-items-center rounded-lg ring-1 transition-colors", danger ? "text-red-600 ring-red-200 hover:bg-red-50" : "text-ink-600 ring-ink-200 hover:bg-brand-50 hover:text-brand-700")}
    >
      <Icon className="size-4" aria-hidden />
    </button>
  );
}

function useEscape(onClose: () => void) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
}

function DialogHead({ id, title, sub, onClose }: { id: string; title: string; sub?: string; onClose: () => void }) {
  const t = useTranslations("dashboard.staff");
  return (
    <div className="mb-5 flex items-start justify-between gap-3">
      <div>
        <h2 id={id} className="font-display text-xl font-extrabold text-ink-900">
          {title}
        </h2>
        {sub && <p className="mt-1 text-sm text-ink-500">{sub}</p>}
      </div>
      <button type="button" onClick={onClose} aria-label={t("close")} className="grid size-9 shrink-0 place-items-center rounded-full text-ink-500 hover:bg-ink-100">
        <X className="size-5" aria-hidden />
      </button>
    </div>
  );
}

function StaffDialog({ staff, events, onClose, onDone }: { staff: Staff | null; events: EventOpt[]; onClose: () => void; onDone: (message: string, created?: Credentials) => void }) {
  const t = useTranslations("dashboard.staff");
  const locale = useLocale();
  const [name, setName] = useState(staff?.name ?? "");
  const [email, setEmail] = useState(staff?.email ?? "");
  const [phone, setPhone] = useState(staff?.phone ?? "");
  const [role, setRole] = useState<StaffRole>(staff?.role ?? "box_office");
  const [active, setActive] = useState(staff ? staff.status === "active" : true);
  const [picked, setPicked] = useState<number[]>(staff?.event_ids ?? []);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  useEscape(onClose);

  const toggle = (id: number) => setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));
  const all = events.length > 0 && events.every((e) => picked.includes(e.id));

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const err: Record<string, string> = {};
    if (name.trim().length < 2) err.name = t("form.errName");
    if (!staff && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) err.email = t("form.errEmail");
    if (phone.trim() && !/^\+?[0-9 ]{8,18}$/.test(phone.trim())) err.phone = t("form.errPhone");
    setErrors(err);
    if (Object.keys(err).length) return;
    setBusy(true);
    try {
      if (staff) {
        const r = await api<{ message: string }>(`/organizer/staff/${staff.id}`, {
          method: "PATCH",
          locale,
          body: { name, phone: phone || null, role, status: active ? "active" : "suspended", event_ids: picked },
        });
        onDone(r.message);
      } else {
        const r = await api<{ message: string; password: string; data: Staff }>("/organizer/staff", { method: "POST", locale, body: { name, email, phone: phone || null, role, event_ids: picked } });
        onDone(r.message, { name: r.data.name, email: r.data.email, password: r.password, fresh: true });
      }
    } catch (e) {
      if (e instanceof ApiError && Object.keys(e.errors).length) setErrors(Object.fromEntries(Object.entries(e.errors).map(([k, v]) => [k.startsWith("event_ids") ? "event_ids" : k, v[0] ?? ""])));
      else setErrors({ form: e instanceof Error ? e.message : t("error") });
    } finally {
      setBusy(false);
    }
  }

  const err = (k: string) => errors[k] && <p className="mt-1 text-xs text-red-600">{errors[k]}</p>;

  return (
    <Dialog labelledBy="staff-title" onClose={onClose}>
      <form onSubmit={submit} className="p-5 sm:p-7" noValidate>
        <DialogHead id="staff-title" title={staff ? t("form.editTitle") : t("form.addTitle")} sub={staff ? staff.email : t("form.addSub")} onClose={onClose} />
        {errors.form && (
          <p role="alert" className="mb-4 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700 ring-1 ring-red-200">
            {errors.form}
          </p>
        )}

        <fieldset className="mb-4">
          <legend className="mb-1.5 block text-sm font-semibold text-ink-800">{t("form.role")}</legend>
          <div className="grid gap-2 sm:grid-cols-2">
            {(["box_office", "gate"] as const).map((r) => {
              const Icon = ROLE_ICON[r];
              return (
                <label key={r} className={cn("flex cursor-pointer gap-3 rounded-xl p-3 ring-1 transition-colors", role === r ? "bg-brand-50 ring-2 ring-brand-500" : "ring-ink-200 hover:bg-ink-50")}>
                  <input type="radio" name="role" value={r} checked={role === r} onChange={() => setRole(r)} className="sr-only" />
                  <Icon className={cn("mt-0.5 size-5 shrink-0", role === r ? "text-brand-600" : "text-ink-500")} aria-hidden />
                  <span>
                    <span className="block text-sm font-semibold text-ink-900">{t(`roles.${r}`)}</span>
                    <span className="block text-xs text-ink-600">{t(`roleText.${r}`)}</span>
                  </span>
                </label>
              );
            })}
          </div>
        </fieldset>

        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block sm:col-span-2">
            <span className="mb-1.5 block text-sm font-semibold text-ink-800">{t("form.name")}</span>
            <input value={name} onChange={(e) => setName(e.target.value)} maxLength={120} placeholder={t("form.namePlaceholder")} className={FIELD} aria-invalid={!!errors.name} />
            {err("name")}
          </label>
          <label className="block">
            <span className="mb-1.5 block text-sm font-semibold text-ink-800">{t("form.email")}</span>
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} disabled={!!staff} className={FIELD} aria-invalid={!!errors.email} />
            {err("email")}
            {!staff && !errors.email && <p className="mt-1 text-xs text-ink-500">{t("form.emailHint")}</p>}
          </label>
          <label className="block">
            <span className="mb-1.5 block text-sm font-semibold text-ink-800">{t("form.phone")}</span>
            <input type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+227 90 00 00 00" className={FIELD} aria-invalid={!!errors.phone} />
            {err("phone")}
          </label>
        </div>

        <fieldset className="mt-4">
          <div className="mb-1.5 flex items-center justify-between gap-3">
            <legend className="text-sm font-semibold text-ink-800">{t("form.events")}</legend>
            {events.length > 0 && (
              <button type="button" onClick={() => setPicked(all ? [] : events.map((e) => e.id))} className="text-xs font-semibold text-brand-700 hover:underline">
                {all ? t("form.none") : t("form.all")}
              </button>
            )}
          </div>
          {events.length === 0 ? (
            <p className="rounded-xl bg-ink-50 px-4 py-3 text-sm text-ink-600">{t("form.noEvents")}</p>
          ) : (
            <ul className="max-h-56 divide-y divide-ink-100 overflow-y-auto rounded-xl ring-1 ring-ink-200">
              {events.map((ev) => (
                <li key={ev.id}>
                  <label className="flex cursor-pointer items-center gap-3 px-3.5 py-2.5 hover:bg-ink-50">
                    <input type="checkbox" checked={picked.includes(ev.id)} onChange={() => toggle(ev.id)} className="size-4 shrink-0 rounded accent-brand-600" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium text-ink-900">{ev.title}</span>
                      <span className="block text-xs text-ink-500">
                        {ev.starts_at ? dateTime(ev.starts_at, locale).date : "—"}
                        {ev.status === "draft" && ` · ${t("form.draft")}`}
                      </span>
                    </span>
                  </label>
                </li>
              ))}
            </ul>
          )}
          {err("event_ids")}
          <p className="mt-1.5 text-xs text-ink-500">{t("form.eventsHint", { count: picked.length })}</p>
        </fieldset>

        {staff && (
          <label className="mt-4 flex items-start gap-3 rounded-xl p-3 ring-1 ring-ink-200">
            <input type="checkbox" checked={active} onChange={(e) => setActive(e.target.checked)} className="mt-0.5 size-4 shrink-0 rounded accent-brand-600" />
            <span>
              <span className="block text-sm font-semibold text-ink-900">{t("form.active")}</span>
              <span className="block text-xs text-ink-600">{t("form.activeHint")}</span>
            </span>
          </label>
        )}

        <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button type="button" onClick={onClose} className="h-11 rounded-xl px-5 text-sm font-semibold text-ink-700 ring-1 ring-ink-200 hover:bg-ink-50">
            {t("form.cancel")}
          </button>
          <button type="submit" disabled={busy} className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-brand-600 px-6 text-sm font-bold text-white hover:bg-brand-700 disabled:opacity-60">
            {busy ? <Loader2 className="size-4 animate-spin" aria-hidden /> : staff ? <Check className="size-4" aria-hidden /> : <UserPlus className="size-4" aria-hidden />}
            {staff ? t("form.save") : t("form.create")}
          </button>
        </div>
      </form>
    </Dialog>
  );
}

function ConfirmDialog({ kind, staff, onClose, onDone }: { kind: "password" | "delete"; staff: Staff; onClose: () => void; onDone: (message: string, password?: string) => void }) {
  const t = useTranslations("dashboard.staff");
  const locale = useLocale();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  useEscape(onClose);

  async function go() {
    setBusy(true);
    setError(null);
    try {
      if (kind === "password") {
        const r = await api<{ message: string; password: string }>(`/organizer/staff/${staff.id}/password`, { method: "POST", locale });
        onDone(r.message, r.password);
      } else {
        const r = await api<{ message: string }>(`/organizer/staff/${staff.id}`, { method: "DELETE", locale });
        onDone(r.message);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : t("error"));
      setBusy(false);
    }
  }

  return (
    <Dialog labelledBy="confirm-title" onClose={onClose}>
      <div className="p-5 sm:p-7">
        <DialogHead id="confirm-title" title={t(`confirm.${kind}Title`, { name: staff.name })} onClose={onClose} />
        <p className="flex gap-2 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-800 ring-1 ring-amber-200">
          <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden />
          {t(`confirm.${kind}Text`)}
        </p>
        {error && <p className="mt-3 text-sm text-red-600">{error}</p>}
        <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button type="button" onClick={onClose} className="h-11 rounded-xl px-5 text-sm font-semibold text-ink-700 ring-1 ring-ink-200 hover:bg-ink-50">
            {t("form.cancel")}
          </button>
          <button
            type="button"
            onClick={go}
            disabled={busy}
            className={cn("inline-flex h-11 items-center justify-center gap-2 rounded-xl px-6 text-sm font-bold text-white disabled:opacity-60", kind === "delete" ? "bg-red-600 hover:bg-red-700" : "bg-brand-600 hover:bg-brand-700")}
          >
            {busy && <Loader2 className="size-4 animate-spin" aria-hidden />}
            {t(`confirm.${kind}Go`)}
          </button>
        </div>
      </div>
    </Dialog>
  );
}

function CredentialsDialog({ creds, onClose }: { creds: Credentials; onClose: () => void }) {
  const t = useTranslations("dashboard.staff");
  const [copied, setCopied] = useState(false);
  const [loginUrl, setLoginUrl] = useState("/auth/login");
  useEscape(onClose);
  useEffect(() => setLoginUrl(`${window.location.origin}/auth/login`), []);

  const text = t("creds.copyText", { name: creds.name, url: loginUrl, email: creds.email, password: creds.password });
  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  return (
    <Dialog labelledBy="creds-title" onClose={onClose}>
      <div className="p-5 sm:p-7">
        <DialogHead id="creds-title" title={creds.fresh ? t("creds.createdTitle") : t("creds.resetTitle")} sub={creds.name} onClose={onClose} />
        <dl className="space-y-3 rounded-2xl bg-brand-50/60 p-4 text-sm ring-1 ring-brand-100">
          <div>
            <dt className="text-xs text-ink-500">{t("creds.url")}</dt>
            <dd className="break-all font-semibold text-ink-900">{loginUrl}</dd>
          </div>
          <div>
            <dt className="text-xs text-ink-500">{t("creds.email")}</dt>
            <dd className="break-all font-semibold text-ink-900">{creds.email}</dd>
          </div>
          <div>
            <dt className="text-xs text-ink-500">{t("creds.password")}</dt>
            <dd className="font-mono text-lg font-bold tracking-wider text-brand-800">{creds.password}</dd>
          </div>
        </dl>
        <p className="mt-4 flex gap-2 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-800 ring-1 ring-amber-200">
          <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden />
          {t("creds.once")}
        </p>
        <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button type="button" onClick={onClose} className="h-11 rounded-xl px-5 text-sm font-semibold text-ink-700 ring-1 ring-ink-200 hover:bg-ink-50">
            {t("creds.done")}
          </button>
          <button type="button" onClick={copy} className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-brand-600 px-6 text-sm font-bold text-white hover:bg-brand-700">
            {copied ? <Check className="size-4" aria-hidden /> : <Copy className="size-4" aria-hidden />}
            {copied ? t("creds.copied") : t("creds.copy")}
          </button>
        </div>
      </div>
    </Dialog>
  );
}
