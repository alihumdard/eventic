"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import { useLocale, useTranslations } from "next-intl";
import {
  Bell,
  CalendarClock,
  CalendarDays,
  Check,
  CircleAlert,
  CircleCheck,
  Eye,
  EyeOff,
  FileText,
  Globe,
  Lightbulb,
  Link2,
  Lock,
  MapPin,
  QrCode,
  ShoppingCart,
  Ticket,
  Users,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { api, ApiError } from "@/lib/api";
import { cn } from "@/lib/cn";
import { categoryStyle } from "@/lib/event-media";
import { formatEventDate } from "@/lib/format";
import { joinDateTime, nigerInstant, splitIso, type OrgEvent, type WizardStep } from "@/lib/organizer-events";
import { Field, FormSection, inputCls } from "../form";
import { WizardActions } from "./WizardActions";

type Visibility = OrgEvent["visibility"];
type Form = {
  max: string;
  visibility: Visibility;
  ss_date: string;
  ss_time: string;
  se_date: string;
  se_time: string;
  show_remaining: boolean;
  refunds_enabled: boolean;
  transfers_enabled: boolean;
  reminders_enabled: boolean;
  refund_policy: string;
};

const VISIBILITY: { v: Visibility; icon: LucideIcon }[] = [
  { v: "public", icon: Globe },
  { v: "unlisted", icon: Link2 },
  { v: "private", icon: Lock },
];
const CHECKS = ["details", "future", "tickets", "poster", "sales_window"] as const;
const CHECK_STEP: Record<(typeof CHECKS)[number], WizardStep> = { details: 1, future: 1, tickets: 2, poster: 3, sales_window: 4 };

function fromEvent(e: OrgEvent): Form {
  const ss = splitIso(e.sales_start);
  const se = splitIso(e.sales_end);
  return {
    max: String(e.max_tickets_per_order ?? 10),
    visibility: e.visibility,
    ss_date: ss.date,
    ss_time: ss.time,
    se_date: se.date,
    se_time: se.time,
    show_remaining: !!e.options.show_remaining,
    refunds_enabled: !!e.options.refunds_enabled,
    transfers_enabled: !!e.options.transfers_enabled,
    reminders_enabled: !!e.options.reminders_enabled,
    refund_policy: e.refund_policy ?? "",
  };
}

/** Step 4: booking limits, visibility, sales period, policies and reminders. */
export function StepSettings({
  event,
  onSaved,
  onBack,
  onGoTo,
}: {
  event: OrgEvent;
  onSaved: (e: OrgEvent, next: boolean) => void;
  onBack: () => void;
  onGoTo: (step: WizardStep) => void;
}) {
  const t = useTranslations("dashboard.wizard");
  const ts = useTranslations("dashboard.wizard.settings");
  const tc = useTranslations("dashboard.wizard.checklist");
  const locale = useLocale();

  const [form, setForm] = useState<Form>(() => fromEvent(event));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState<"draft" | "next" | null>(null);
  const [notice, setNotice] = useState<{ ok: boolean; text: string } | null>(null);
  const saved = useRef(JSON.stringify(fromEvent(event)));
  const dirty = JSON.stringify(form) !== saved.current;

  const set = <K extends keyof Form>(k: K, v: Form[K]) => {
    setForm((f) => ({ ...f, [k]: v }));
    if (notice) setNotice(null);
    const errKey = k === "max" ? "max" : k.startsWith("ss_") ? "sales_start" : k.startsWith("se_") ? "sales_end" : k;
    if (errors[errKey]) setErrors((e) => Object.fromEntries(Object.entries(e).filter(([x]) => x !== errKey)));
  };

  function validate(): Record<string, string> {
    const e: Record<string, string> = {};
    const max = Number(form.max);
    if (!/^\d+$/.test(form.max) || max < 1 || max > 50) e.max = ts("errMax");
    const ss = nigerInstant(form.ss_date, form.ss_time);
    const se = nigerInstant(form.se_date, form.se_time);
    const eventEnd = event.ends_at ?? event.starts_at;
    if (se && se.getTime() <= Date.now()) e.sales_end = ts("errSalesPast");
    else if (ss && se && se <= ss) e.sales_end = ts("errSalesEnd");
    if (ss && eventEnd && ss >= new Date(eventEnd)) e.sales_start = ts("errSalesStart");
    return e;
  }

  async function save(next: boolean) {
    setNotice(null);
    const e = validate();
    setErrors(e);
    const first = Object.keys(e)[0];
    if (first) {
      setNotice({ ok: false, text: t("fixErrors") });
      window.setTimeout(() => {
        const el = document.getElementById(first === "sales_start" ? "ss_date" : first === "sales_end" ? "se_date" : first);
        el?.scrollIntoView({ behavior: "smooth", block: "center" });
        el?.focus({ preventScroll: true });
      }, 50);
      return;
    }
    setBusy(next ? "next" : "draft");
    try {
      const res = await api<{ data: OrgEvent }>(`/organizer/events/${event.id}`, {
        method: "PATCH",
        locale,
        body: {
          max_tickets_per_order: Number(form.max),
          visibility: form.visibility,
          sales_start: joinDateTime(form.ss_date, form.ss_time),
          sales_end: joinDateTime(form.se_date, form.se_time),
          refund_policy: form.refund_policy.trim() || null,
          options: {
            show_remaining: form.show_remaining,
            refunds_enabled: form.refunds_enabled,
            transfers_enabled: form.transfers_enabled,
            reminders_enabled: form.reminders_enabled,
          },
        },
      });
      saved.current = JSON.stringify(fromEvent(res.data));
      setForm(fromEvent(res.data));
      if (!next) setNotice({ ok: true, text: t("saved") });
      onSaved(res.data, next);
    } catch (err) {
      if (err instanceof ApiError && Object.keys(err.errors).length) {
        const mapped: Record<string, string> = {};
        for (const [k, v] of Object.entries(err.errors)) mapped[k === "max_tickets_per_order" ? "max" : k] = v[0] ?? "";
        setErrors(mapped);
      }
      setNotice({ ok: false, text: err instanceof Error && err.message ? err.message : t("fixErrors") });
    } finally {
      setBusy(null);
    }
  }

  function back() {
    if (dirty && !window.confirm(t("leaveUnsaved"))) return;
    onBack();
  }

  const style = categoryStyle(event.category);
  const title = (locale === "en" && event.title_en) || event.title_fr;
  const active = event.categories.filter((c) => c.is_active);
  const capacity = active.reduce((s, c) => s + c.quota, 0);
  // The sales window check reflects what is typed, the others what is saved.
  const checks: Record<string, boolean> = { ...event.checklist, sales_window: !validate().sales_end };

  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        save(true);
      }}
      className="space-y-6"
    >
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
        <div className="grid min-w-0 grid-cols-1 content-start gap-6 2xl:grid-cols-2">
          {/* Booking */}
          <FormSection icon={ShoppingCart} title={ts("booking")} sub={ts("bookingSub")}>
            <Field id="max" label={ts("maxPerOrder")} hint={ts("maxPerOrderHint")} error={errors.max}>
              <input
                id="max"
                inputMode="numeric"
                value={form.max}
                onChange={(e) => set("max", e.target.value.replace(/\D/g, "").slice(0, 2))}
                className={cn(inputCls(!!errors.max), "max-w-[8rem] tabular-nums")}
                aria-invalid={!!errors.max || undefined}
              />
            </Field>
            <Toggle id="show_remaining" label={ts("showRemaining")} hint={ts("showRemainingHint")} on={form.show_remaining} onChange={(v) => set("show_remaining", v)} className="mt-5" />
          </FormSection>

          {/* Visibility */}
          <FormSection icon={Eye} title={ts("visibility")} sub={ts("visibilitySub")}>
            <div role="radiogroup" aria-label={ts("visibility")} className="space-y-2.5">
              {VISIBILITY.map(({ v, icon: Icon }) => {
                const on = form.visibility === v;
                return (
                  <button
                    key={v}
                    type="button"
                    role="radio"
                    aria-checked={on}
                    onClick={() => set("visibility", v)}
                    className={cn(
                      "flex w-full items-start gap-3 rounded-xl border p-3.5 text-left outline-none transition-colors",
                      on ? "border-brand-500 bg-brand-50/70 ring-1 ring-brand-500" : "border-ink-200 hover:border-brand-300 hover:bg-brand-50/30",
                    )}
                  >
                    <span className={cn("mt-0.5 grid size-5 shrink-0 place-items-center rounded-full border-2", on ? "border-brand-600" : "border-ink-300")}>
                      {on && <span className="size-2.5 rounded-full bg-brand-600" />}
                    </span>
                    <Icon className={cn("mt-0.5 size-5 shrink-0", on ? "text-brand-600" : "text-ink-400")} aria-hidden />
                    <span>
                      <span className="block text-sm font-semibold text-ink-900">{ts(v)}</span>
                      <span className="block text-xs text-ink-500">{ts(`${v}Hint`)}</span>
                    </span>
                  </button>
                );
              })}
            </div>
          </FormSection>

          {/* Sales period */}
          <FormSection icon={CalendarClock} title={ts("sales")} sub={ts("salesSub")} className="2xl:col-span-2">
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
              <DateTime
                label={ts("salesStart")}
                hint={ts("salesStartHint")}
                idDate="ss_date"
                idTime="ss_time"
                date={form.ss_date}
                time={form.ss_time}
                onDate={(v) => {
                  set("ss_date", v);
                  if (v && !form.ss_time) set("ss_time", "00:00");
                }}
                onTime={(v) => set("ss_time", v)}
                error={errors.sales_start}
                dateLabel={ts("date")}
                timeLabel={ts("time")}
              />
              <DateTime
                label={ts("salesEnd")}
                hint={ts("salesEndHint")}
                idDate="se_date"
                idTime="se_time"
                date={form.se_date}
                time={form.se_time}
                onDate={(v) => {
                  set("se_date", v);
                  if (v && !form.se_time) set("se_time", "23:59");
                }}
                onTime={(v) => set("se_time", v)}
                error={errors.sales_end}
                dateLabel={ts("date")}
                timeLabel={ts("time")}
              />
            </div>
          </FormSection>

          {/* Access: built in */}
          <FormSection icon={QrCode} title={ts("access")} sub={ts("accessSub")}>
            <ul className="space-y-2.5">
              {(ts.raw("accessList") as string[]).map((item) => (
                <li key={item} className="flex items-center gap-3 text-sm text-ink-700">
                  <span className="grid size-6 shrink-0 place-items-center rounded-full bg-emerald-100 text-emerald-700">
                    <Check className="size-3.5" aria-hidden />
                  </span>
                  <span className="flex-1">{item}</span>
                  <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">{ts("included")}</span>
                </li>
              ))}
            </ul>
          </FormSection>

          {/* Notifications */}
          <FormSection icon={Bell} title={ts("notifications")} sub={ts("notificationsSub")}>
            <Toggle id="reminders_enabled" label={ts("reminders")} hint={ts("remindersHint")} on={form.reminders_enabled} onChange={(v) => set("reminders_enabled", v)} />
          </FormSection>

          {/* Policies */}
          <FormSection icon={FileText} title={ts("policies")} sub={ts("policiesSub")} className="2xl:col-span-2">
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              <Toggle id="refunds_enabled" label={ts("refunds")} hint={ts("refundsHint")} on={form.refunds_enabled} onChange={(v) => set("refunds_enabled", v)} />
              <Toggle id="transfers_enabled" label={ts("transfers")} hint={ts("transfersHint")} on={form.transfers_enabled} onChange={(v) => set("transfers_enabled", v)} />
            </div>
            <Field id="refund_policy" label={ts("refundPolicy")} optionalLabel={t("optional")} error={errors.refund_policy} counter={`${form.refund_policy.length} / 2000`} className="mt-5">
              <textarea
                id="refund_policy"
                rows={4}
                maxLength={2000}
                value={form.refund_policy}
                onChange={(e) => set("refund_policy", e.target.value)}
                placeholder={ts("refundPolicyPh")}
                className={cn(inputCls(!!errors.refund_policy), "h-auto resize-y py-2.5")}
              />
            </Field>
          </FormSection>
        </div>

        {/* Summary, checklist, tips */}
        <aside className="min-w-0 space-y-6 xl:sticky xl:top-24 xl:self-start">
          <section className="overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-ink-100">
            <h2 className="flex items-center gap-2 px-5 pt-5 font-display text-base font-extrabold text-ink-900">
              <CalendarDays className="size-5 text-brand-600" aria-hidden />
              {ts("summary")}
            </h2>
            <div className="p-4">
              <div className={cn("relative aspect-[16/9] overflow-hidden rounded-xl bg-gradient-to-br", style.bg)}>
                {event.poster_url ? (
                  <Image src={event.poster_url} alt="" fill sizes="340px" className="object-cover" unoptimized />
                ) : style.image ? (
                  <Image src={style.image} alt="" fill sizes="340px" className="object-cover opacity-60" />
                ) : null}
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/10 to-transparent" aria-hidden />
                <span className="absolute right-2.5 top-2.5 inline-flex items-center gap-1 rounded-full bg-white/90 px-2 py-0.5 text-[11px] font-semibold text-ink-700">
                  {form.visibility === "public" ? <Globe className="size-3" aria-hidden /> : form.visibility === "unlisted" ? <Link2 className="size-3" aria-hidden /> : <EyeOff className="size-3" aria-hidden />}
                  {ts(form.visibility)}
                </span>
                <p className="absolute inset-x-3 bottom-2.5 line-clamp-2 font-display text-base font-extrabold leading-tight text-white">{title}</p>
              </div>
              <ul className="mt-3 space-y-1.5 text-sm text-ink-600">
                {event.starts_at && (
                  <li className="flex items-center gap-2">
                    <CalendarDays className="size-4 text-brand-500" aria-hidden />
                    {formatEventDate(event.starts_at, locale)}
                  </li>
                )}
                <li className="flex items-center gap-2">
                  <MapPin className="size-4 text-brand-500" aria-hidden />
                  <span className="truncate">{event.venue_name}</span>
                </li>
                <li className="flex items-center gap-2">
                  <Ticket className="size-4 text-brand-500" aria-hidden />
                  {ts("ticketTypes", { count: active.length })}
                </li>
                <li className="flex items-center gap-2">
                  <Users className="size-4 text-brand-500" aria-hidden />
                  {ts("capacity", { count: capacity.toLocaleString(locale === "en" ? "en-US" : "fr-FR") })}
                </li>
              </ul>
            </div>
          </section>

          <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-ink-100">
            <h2 className="flex items-center gap-2 font-display text-base font-extrabold text-ink-900">
              <CircleCheck className="size-5 text-brand-600" aria-hidden />
              {tc("title")}
            </h2>
            <p className="text-xs text-ink-500">{tc("sub")}</p>
            <ul className="mt-3 space-y-2">
              {CHECKS.map((k) => {
                const ok = !!checks[k];
                return (
                  <li key={k} className="flex items-center gap-2.5 text-sm">
                    {ok ? <CircleCheck className="size-5 shrink-0 text-emerald-600" aria-hidden /> : <CircleAlert className="size-5 shrink-0 text-amber-500" aria-hidden />}
                    <span className={cn("flex-1", ok ? "text-ink-700" : "font-medium text-ink-900")}>{tc(k)}</span>
                    {!ok && CHECK_STEP[k] !== 4 && (
                      <button type="button" onClick={() => onGoTo(CHECK_STEP[k])} className="text-xs font-semibold text-brand-700 hover:text-brand-800">
                        {tc("fix")}
                      </button>
                    )}
                  </li>
                );
              })}
            </ul>
          </section>

          <section className="rounded-2xl bg-brand-50/70 p-5 ring-1 ring-brand-100">
            <h2 className="flex items-center gap-2 font-display text-base font-extrabold text-ink-900">
              <Lightbulb className="size-5 text-amber-500" aria-hidden />
              {t("tips")}
            </h2>
            <ul className="mt-3 space-y-2 text-sm text-ink-700">
              {(ts.raw("tips") as string[]).map((tip) => (
                <li key={tip} className="flex gap-2">
                  <span className="mt-2 size-1.5 shrink-0 rounded-full bg-brand-500" aria-hidden />
                  {tip}
                </li>
              ))}
            </ul>
          </section>
        </aside>
      </div>

      <WizardActions
        onBack={back}
        backLabel={t("prev", { step: t("steps.3") })}
        onSaveDraft={() => save(false)}
        nextLabel={t("next", { step: t("steps.5") })}
        busy={busy}
        notice={notice}
      />
    </form>
  );
}

function Toggle({ id, label, hint, on, onChange, className }: { id: string; label: string; hint?: string; on: boolean; onChange: (v: boolean) => void; className?: string }) {
  return (
    <div className={cn("flex items-start justify-between gap-4", className)}>
      <span>
        <label htmlFor={id} className="block cursor-pointer text-sm font-semibold text-ink-800">
          {label}
        </label>
        {hint && <span className="block text-xs text-ink-500">{hint}</span>}
      </span>
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={on}
        onClick={() => onChange(!on)}
        className={cn("relative mt-0.5 h-6 w-11 shrink-0 rounded-full outline-none transition-colors focus-visible:ring-2 focus-visible:ring-brand-400 focus-visible:ring-offset-2", on ? "bg-brand-600" : "bg-ink-200")}
      >
        <span className={cn("absolute top-0.5 size-5 rounded-full bg-white shadow transition-all", on ? "left-[1.375rem]" : "left-0.5")} />
      </button>
    </div>
  );
}

function DateTime({
  label,
  hint,
  idDate,
  idTime,
  date,
  time,
  onDate,
  onTime,
  error,
  dateLabel,
  timeLabel,
}: {
  label: string;
  hint: string;
  idDate: string;
  idTime: string;
  date: string;
  time: string;
  onDate: (v: string) => void;
  onTime: (v: string) => void;
  error?: string;
  dateLabel: string;
  timeLabel: string;
}) {
  return (
    <fieldset>
      <legend className="text-sm font-semibold text-ink-800">{label}</legend>
      <p className="text-xs text-ink-500">{hint}</p>
      <div className="mt-2 grid grid-cols-[minmax(0,1fr)_minmax(8.5rem,0.8fr)] gap-2.5">
        <input id={idDate} type="date" aria-label={`${label} · ${dateLabel}`} value={date} onChange={(e) => onDate(e.target.value)} className={inputCls(!!error)} aria-invalid={!!error || undefined} aria-describedby={error ? `${idDate}-error` : undefined} />
        <input id={idTime} type="time" aria-label={`${label} · ${timeLabel}`} value={time} onChange={(e) => onTime(e.target.value)} disabled={!date} className={cn(inputCls(!!error), "disabled:opacity-50")} />
      </div>
      {error && (
        <p id={`${idDate}-error`} className="mt-1.5 text-xs font-medium text-red-600">
          {error}
        </p>
      )}
    </fieldset>
  );
}
