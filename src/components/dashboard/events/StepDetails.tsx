"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import { useLocale, useTranslations } from "next-intl";
import {
  ArrowLeft,
  ArrowRight,
  CalendarClock,
  CalendarDays,
  Clapperboard,
  Ellipsis,
  FileText,
  Laugh,
  Lightbulb,
  Loader2,
  MapPin,
  MicVocal,
  Music,
  PartyPopper,
  Save,
  Shapes,
  Volleyball,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { api, ApiError } from "@/lib/api";
import { cn } from "@/lib/cn";
import { categoryStyle } from "@/lib/event-media";
import { formatEventDate } from "@/lib/format";
import { joinDateTime, nigerInstant, NIGER_CITIES, splitIso, type OrgEvent } from "@/lib/organizer-events";
import { Field, FormSection, inputCls } from "../form";

const CATEGORIES: { key: string; icon: LucideIcon }[] = [
  { key: "concert", icon: Music },
  { key: "conference", icon: MicVocal },
  { key: "comedy", icon: Laugh },
  { key: "sport", icon: Volleyball },
  { key: "theatre", icon: Clapperboard },
  { key: "festival", icon: PartyPopper },
  { key: "other", icon: Ellipsis },
];

const MAX_TITLE = 150;
const MAX_DESC = 5000;

type Form = {
  title_fr: string;
  title_en: string;
  description_fr: string;
  description_en: string;
  category: string;
  start_date: string;
  start_time: string;
  end_date: string;
  end_time: string;
  venue_name: string;
  venue_address: string;
  city: string;
};
type Errors = Partial<Record<keyof Form, string>>;

function initial(e: OrgEvent | null): Form {
  const s = splitIso(e?.starts_at);
  const en = splitIso(e?.ends_at);
  return {
    title_fr: e?.title_fr ?? "",
    title_en: e?.title_en ?? "",
    description_fr: e?.description_fr ?? "",
    description_en: e?.description_en ?? "",
    category: e?.category ?? "",
    start_date: s.date,
    start_time: s.time || "20:00",
    end_date: en.date,
    end_time: en.time,
    venue_name: e?.venue_name ?? "",
    venue_address: e?.venue_address ?? "",
    city: e?.city ?? "Niamey",
  };
}

// API error keys → form fields
const API_FIELD: Record<string, keyof Form> = {
  title_fr: "title_fr",
  title_en: "title_en",
  description_fr: "description_fr",
  description_en: "description_en",
  category: "category",
  starts_at: "start_date",
  ends_at: "end_date",
  venue_name: "venue_name",
  venue_address: "venue_address",
  city: "city",
};

/** Step 1: title and description (FR required, EN optional), category, date and time, venue. */
export function StepDetails({ event, onSaved }: { event: OrgEvent | null; onSaved: (e: OrgEvent, next: boolean) => void }) {
  const t = useTranslations("dashboard.wizard");
  const tc = useTranslations("categories");
  const locale = useLocale();
  const [form, setForm] = useState<Form>(() => initial(event));
  const [errors, setErrors] = useState<Errors>({});
  const [lang, setLang] = useState<"fr" | "en">("fr");
  const [busy, setBusy] = useState<"draft" | "next" | null>(null);
  const [notice, setNotice] = useState<{ ok: boolean; text: string } | null>(null);

  const set = <K extends keyof Form>(key: K, value: Form[K]) => {
    setForm((f) => ({ ...f, [key]: value }));
    if (notice) setNotice(null);
    if (errors[key]) setErrors((e) => ({ ...e, [key]: undefined }));
  };

  function validate(): Errors {
    const e: Errors = {};
    const req: (keyof Form)[] = ["title_fr", "description_fr", "category", "start_date", "start_time", "venue_name"];
    for (const k of req) if (!form[k].trim()) e[k] = t("errRequired");
    const start = nigerInstant(form.start_date, form.start_time);
    if (start && start.getTime() <= Date.now()) e.start_date = t("errPast");
    const end = nigerInstant(form.end_date, form.end_time || "23:59");
    if (start && end && end.getTime() <= start.getTime()) e.end_date = t("errEnd");
    return e;
  }

  /** Scroll to and focus the first field in error (in page order). */
  function focusFirst(e: Errors) {
    const order: (keyof Form)[] = ["title_fr", "description_fr", "title_en", "description_en", "category", "start_date", "start_time", "end_date", "venue_name", "venue_address", "city"];
    const first = order.find((k) => e[k]);
    if (!first) return;
    window.setTimeout(() => {
      const el = first === "category" ? document.querySelector<HTMLElement>('[role="radiogroup"] button') : document.getElementById(first);
      el?.scrollIntoView({ behavior: "smooth", block: "center" });
      el?.focus({ preventScroll: true });
    }, 50);
  }

  async function save(next: boolean) {
    setNotice(null);
    const e = validate();
    setErrors(e);
    if (Object.keys(e).length) {
      if (e.title_fr || e.description_fr) setLang("fr");
      setNotice({ ok: false, text: t("fixErrors") });
      focusFirst(e);
      return;
    }
    setBusy(next ? "next" : "draft");
    const body = {
      title_fr: form.title_fr.trim(),
      title_en: form.title_en.trim() || null,
      description_fr: form.description_fr.trim(),
      description_en: form.description_en.trim() || null,
      category: form.category,
      starts_at: joinDateTime(form.start_date, form.start_time),
      ends_at: form.end_date ? joinDateTime(form.end_date, form.end_time || "23:59") : null,
      venue_name: form.venue_name.trim(),
      venue_address: form.venue_address.trim() || null,
      city: form.city.trim() || "Niamey",
    };
    try {
      const res = event
        ? await api<{ data: OrgEvent }>(`/organizer/events/${event.id}`, { method: "PATCH", body, locale })
        : await api<{ data: OrgEvent }>("/organizer/events", { method: "POST", body, locale });
      if (!next) setNotice({ ok: true, text: t("saved") });
      onSaved(res.data, next);
    } catch (err) {
      if (err instanceof ApiError && Object.keys(err.errors).length) {
        const mapped: Errors = {};
        for (const [k, v] of Object.entries(err.errors)) {
          const f = API_FIELD[k];
          if (f) mapped[f] = v[0];
        }
        setErrors(mapped);
        if (mapped.title_fr || mapped.description_fr) setLang("fr");
        focusFirst(mapped);
      }
      setNotice({ ok: false, text: err instanceof Error && err.message ? err.message : t("fixErrors") });
    } finally {
      setBusy(null);
    }
  }

  const titleKey = lang === "fr" ? "title_fr" : "title_en";
  const descKey = lang === "fr" ? "description_fr" : "description_en";
  const aria = (k: keyof Form) => ({ "aria-invalid": !!errors[k] || undefined, "aria-describedby": errors[k] ? `${k}-error` : undefined });

  // Live preview
  const style = categoryStyle(form.category || "other");
  const previewTitle = (locale === "en" && form.title_en.trim()) || form.title_fr.trim();
  const startIso = useMemo(() => nigerInstant(form.start_date, form.start_time)?.toISOString() ?? null, [form.start_date, form.start_time]);

  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        save(true);
      }}
      className="space-y-6"
    >
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_320px]">
        <div className="min-w-0 space-y-6">
          {/* Basics */}
          <FormSection
            icon={FileText}
            title={t("basics")}
            sub={t("basicsSub")}
            aside={
              <div role="tablist" aria-label={t("lang")} className="flex shrink-0 rounded-xl bg-ink-100 p-1">
                {(["fr", "en"] as const).map((l) => {
                  const bad = l === "fr" && (errors.title_fr || errors.description_fr);
                  const filled = l === "fr" ? form.title_fr || form.description_fr : form.title_en || form.description_en;
                  return (
                    <button
                      key={l}
                      type="button"
                      role="tab"
                      aria-selected={lang === l}
                      onClick={() => setLang(l)}
                      className={cn(
                        "relative flex h-8 items-center gap-1.5 rounded-lg px-3 text-xs font-bold uppercase outline-none transition-colors",
                        lang === l ? "bg-white text-brand-700 shadow-sm" : "text-ink-600 hover:text-ink-900",
                      )}
                    >
                      {l}
                      {l === "fr" && <span className="text-red-600">*</span>}
                      <span
                        className={cn("size-1.5 rounded-full", bad ? "bg-red-500" : filled ? "bg-emerald-500" : "bg-ink-300")}
                        aria-hidden
                      />
                    </button>
                  );
                })}
              </div>
            }
          >
            <p className="-mt-2 mb-4 rounded-xl bg-brand-50/70 px-3.5 py-2.5 text-xs text-brand-800">{t("langHint")}</p>
            <div className="space-y-5">
              <Field
                id={titleKey}
                label={`${t("title")} (${lang.toUpperCase()})`}
                required={lang === "fr"}
                optionalLabel={t("optional")}
                error={errors[titleKey]}
                counter={t("chars", { count: form[titleKey].length, max: MAX_TITLE })}
              >
                <input
                  id={titleKey}
                  value={form[titleKey]}
                  onChange={(e) => set(titleKey, e.target.value)}
                  maxLength={MAX_TITLE}
                  placeholder={t("titlePh")}
                  lang={lang}
                  className={inputCls(!!errors[titleKey])}
                  {...aria(titleKey)}
                />
              </Field>
              <Field
                id={descKey}
                label={`${t("description")} (${lang.toUpperCase()})`}
                required={lang === "fr"}
                optionalLabel={t("optional")}
                error={errors[descKey]}
                counter={t("chars", { count: form[descKey].length, max: MAX_DESC })}
              >
                <textarea
                  id={descKey}
                  value={form[descKey]}
                  onChange={(e) => set(descKey, e.target.value)}
                  maxLength={MAX_DESC}
                  rows={7}
                  placeholder={t("descriptionPh")}
                  lang={lang}
                  className={cn(inputCls(!!errors[descKey]), "h-auto resize-y py-3 leading-relaxed")}
                  {...aria(descKey)}
                />
              </Field>
            </div>
          </FormSection>

          {/* Category */}
          <FormSection icon={Shapes} title={t("category")} sub={t("categorySub")}>
            <div role="radiogroup" aria-label={t("category")} aria-describedby={errors.category ? "category-error" : undefined}>
              <ul className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 2xl:grid-cols-7">
                {CATEGORIES.map(({ key, icon: Icon }) => {
                  const on = form.category === key;
                  return (
                    <li key={key}>
                      <button
                        type="button"
                        role="radio"
                        aria-checked={on}
                        onClick={() => set("category", key)}
                        className={cn(
                          "flex h-[76px] w-full flex-col items-center justify-center gap-1.5 rounded-xl border text-sm font-semibold outline-none transition",
                          on
                            ? "border-brand-500 bg-brand-50 text-brand-700 ring-2 ring-brand-200"
                            : "border-ink-200 bg-white text-ink-700 hover:border-brand-300 hover:bg-brand-50/50 hover:text-brand-700 focus-visible:border-brand-400",
                        )}
                      >
                        <Icon className={cn("size-5", on ? "text-brand-600" : "text-ink-500")} aria-hidden />
                        {tc(key)}
                      </button>
                    </li>
                  );
                })}
              </ul>
              {errors.category && (
                <p id="category-error" className="mt-2 text-xs font-medium text-red-600">
                  {errors.category}
                </p>
              )}
            </div>
          </FormSection>

          {/* Date and time */}
          <FormSection icon={CalendarClock} title={t("when")} sub={t("whenSub")}>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field id="start_date" label={t("startDate")} required error={errors.start_date}>
                <input id="start_date" type="date" value={form.start_date} onChange={(e) => set("start_date", e.target.value)} className={inputCls(!!errors.start_date)} {...aria("start_date")} />
              </Field>
              <Field id="start_time" label={t("startTime")} required error={errors.start_time}>
                <input id="start_time" type="time" value={form.start_time} onChange={(e) => set("start_time", e.target.value)} className={inputCls(!!errors.start_time)} {...aria("start_time")} />
              </Field>
              <Field id="end_date" label={t("endDate")} optionalLabel={t("optional")} error={errors.end_date} hint={t("endHint")}>
                <input
                  id="end_date"
                  type="date"
                  value={form.end_date}
                  min={form.start_date || undefined}
                  onChange={(e) => set("end_date", e.target.value)}
                  className={inputCls(!!errors.end_date)}
                  {...aria("end_date")}
                />
              </Field>
              <Field id="end_time" label={t("endTime")} optionalLabel={t("optional")}>
                <input id="end_time" type="time" value={form.end_time} onChange={(e) => set("end_time", e.target.value)} className={inputCls()} />
              </Field>
            </div>
          </FormSection>

          {/* Venue */}
          <FormSection icon={MapPin} title={t("where")} sub={t("whereSub")}>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field id="venue_name" label={t("venue")} required error={errors.venue_name} className="sm:col-span-2">
                <input id="venue_name" value={form.venue_name} onChange={(e) => set("venue_name", e.target.value)} maxLength={150} placeholder={t("venuePh")} className={inputCls(!!errors.venue_name)} {...aria("venue_name")} />
              </Field>
              <Field id="venue_address" label={t("address")} optionalLabel={t("optional")} error={errors.venue_address}>
                <input id="venue_address" value={form.venue_address} onChange={(e) => set("venue_address", e.target.value)} maxLength={255} placeholder={t("addressPh")} className={inputCls(!!errors.venue_address)} />
              </Field>
              <Field id="city" label={t("city")} error={errors.city}>
                <input id="city" list="niger-cities" value={form.city} onChange={(e) => set("city", e.target.value)} maxLength={80} className={inputCls(!!errors.city)} />
                <datalist id="niger-cities">
                  {NIGER_CITIES.map((c) => (
                    <option key={c} value={c} />
                  ))}
                </datalist>
              </Field>
            </div>
          </FormSection>
        </div>

        {/* Preview and tips */}
        <aside className="min-w-0 space-y-6 xl:sticky xl:top-24 xl:self-start">
          <section className="overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-ink-100">
            <h2 className="flex items-center gap-2 px-5 pt-5 font-display text-base font-extrabold text-ink-900">
              <CalendarDays className="size-5 text-brand-600" aria-hidden />
              {t("summary")}
            </h2>
            <div className="p-4">
              <div className={cn("relative aspect-[16/9] overflow-hidden rounded-xl bg-gradient-to-br", style.bg)}>
                {event?.poster_url ? (
                  <Image src={event.poster_url} alt="" fill sizes="320px" className="object-cover" unoptimized />
                ) : style.image ? (
                  <Image src={style.image} alt="" fill sizes="320px" className="object-cover" />
                ) : (
                  <style.icon className="absolute inset-0 m-auto size-12 text-white/50" aria-hidden />
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/10 to-transparent" aria-hidden />
                <span className="absolute right-2.5 top-2.5 rounded-full bg-white/90 px-2.5 py-0.5 text-[11px] font-semibold text-ink-700">
                  {t("draft")}
                </span>
                <p className="absolute inset-x-3 bottom-2.5 line-clamp-2 font-display text-lg font-extrabold leading-tight text-white">
                  {previewTitle || t("untitled")}
                </p>
              </div>
              <ul className="mt-4 space-y-2.5 text-sm text-ink-700">
                <li className="flex items-start gap-2.5">
                  <CalendarDays className="mt-0.5 size-4 shrink-0 text-brand-500" aria-hidden />
                  <span>{startIso ? formatEventDate(startIso, locale) : <span className="text-ink-400">{t("noDate")}</span>}</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <MapPin className="mt-0.5 size-4 shrink-0 text-brand-500" aria-hidden />
                  <span className="min-w-0 break-words">
                    {form.venue_name.trim() ? (
                      <>
                        {form.venue_name.trim()}
                        {form.city.trim() && <span className="text-ink-500">, {form.city.trim()}</span>}
                      </>
                    ) : (
                      <span className="text-ink-400">{t("noVenue")}</span>
                    )}
                  </span>
                </li>
                {form.category && (
                  <li className="flex items-center gap-2.5">
                    <Shapes className="size-4 shrink-0 text-brand-500" aria-hidden />
                    {tc(form.category)}
                  </li>
                )}
              </ul>
            </div>
          </section>

          <section className="rounded-2xl bg-brand-50/70 p-5 ring-1 ring-brand-100">
            <h2 className="flex items-center gap-2 font-display text-base font-extrabold text-ink-900">
              <Lightbulb className="size-5 text-amber-500" aria-hidden />
              {t("tips")}
            </h2>
            <ul className="mt-3 space-y-2 text-sm text-ink-700">
              {(t.raw("tipsList") as string[]).map((tip) => (
                <li key={tip} className="flex gap-2">
                  <span className="mt-2 size-1.5 shrink-0 rounded-full bg-brand-500" aria-hidden />
                  {tip}
                </li>
              ))}
            </ul>
          </section>
        </aside>
      </div>

      {notice && (
        <p role={notice.ok ? "status" : "alert"} className={cn("rounded-xl px-4 py-3 text-sm font-medium", notice.ok ? "bg-emerald-50 text-emerald-800" : "bg-red-50 text-red-700")}>
          {notice.text}
        </p>
      )}

      {/* Actions */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-[auto_auto_1fr]">
        <Link
          href="/organizer/events"
          className="inline-flex h-12 items-center justify-center gap-2 rounded-xl border border-ink-200 bg-white px-5 text-sm font-semibold text-ink-700 transition-colors hover:border-brand-300 hover:text-brand-700"
        >
          <ArrowLeft className="size-4" aria-hidden />
          {t("back")}
        </Link>
        <button
          type="button"
          onClick={() => save(false)}
          disabled={!!busy}
          className="inline-flex h-12 items-center justify-center gap-2 rounded-xl border border-brand-600 bg-white px-5 text-sm font-semibold text-brand-700 transition-colors hover:bg-brand-50 disabled:opacity-60"
        >
          {busy === "draft" ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <Save className="size-4" aria-hidden />}
          {busy === "draft" ? t("saving") : t("saveDraft")}
        </button>
        <button
          type="submit"
          disabled={!!busy}
          className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-brand-600 to-purple-600 px-6 text-sm font-semibold text-white shadow-[0_10px_24px_rgb(91_33_182/0.25)] transition hover:shadow-[0_14px_30px_rgb(91_33_182/0.32)] disabled:opacity-60"
        >
          {busy === "next" ? t("saving") : t("next", { step: t("steps.2") })}
          {busy === "next" ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <ArrowRight className="size-4" aria-hidden />}
        </button>
      </div>
    </form>
  );
}
