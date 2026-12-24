"use client";

import { useCallback, useEffect, useState } from "react";
import Image from "next/image";
import { useLocale, useTranslations } from "next-intl";
import { Check, ChevronRight, Construction, Home, Loader2 } from "lucide-react";
import { Link, useRouter } from "@/i18n/navigation";
import { api, ApiError } from "@/lib/api";
import { cn } from "@/lib/cn";
import { WIZARD_STEPS, type OrgEvent, type WizardStep } from "@/lib/organizer-events";
import { DashboardShell } from "../DashboardShell";
import { StepDetails } from "./StepDetails";
import { StepMedia } from "./StepMedia";
import { StepSettings } from "./StepSettings";
import { StepTickets } from "./StepTickets";

/**
 * Create-event wizard (screens 22–26). Step 1 creates the draft; afterwards every step edits it at
 * /organizer/events/{id}/edit?step=N, so a draft can be left and finished later.
 */
export function EventWizard({ eventId, step }: { eventId?: number; step: WizardStep }) {
  return (
    <DashboardShell role="organizer">
      <WizardBody eventId={eventId} step={eventId ? step : 1} />
    </DashboardShell>
  );
}

function WizardBody({ eventId, step }: { eventId?: number; step: WizardStep }) {
  const t = useTranslations("dashboard.wizard");
  const td = useTranslations("dashboard");
  const locale = useLocale();
  const router = useRouter();
  const [event, setEvent] = useState<OrgEvent | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!eventId) return;
    setError(null);
    try {
      const res = await api<{ data: OrgEvent }>(`/organizer/events/${eventId}`, { locale });
      setEvent(res.data);
    } catch (err) {
      setError(err instanceof ApiError && err.status === 404 ? t("loadError") : err instanceof Error ? err.message : t("loadError"));
    }
  }, [eventId, locale, t]);

  useEffect(() => {
    load();
  }, [load]);

  const goTo = (id: number, s: WizardStep) => router.push(`/organizer/events/${id}/edit?step=${s}`);
  const editing = !!eventId;

  return (
    <div className="space-y-6">
      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 text-xs text-ink-500">
        <Home className="size-3.5" aria-hidden />
        <Link href="/organizer" className="hover:text-brand-700">
          {td("organizer.crumb")}
        </Link>
        <ChevronRight className="size-3.5 text-ink-300" aria-hidden />
        <Link href="/organizer/events" className="hover:text-brand-700">
          {t("crumbEvents")}
        </Link>
        <ChevronRight className="size-3.5 text-ink-300" aria-hidden />
        <span className="font-semibold text-ink-800">{editing ? t("crumbEdit") : t("crumbNew")}</span>
      </nav>

      {/* Hero */}
      <section className="relative isolate overflow-hidden rounded-2xl bg-brand-950 px-5 py-6 text-white sm:px-8 sm:py-7">
        <Image src="/images/event-hero-concert.jpg" alt="" fill priority sizes="(min-width: 1024px) 75vw, 100vw" className="-z-10 object-cover object-[70%_center] opacity-70" />
        <div className="absolute inset-0 -z-10 bg-gradient-to-r from-brand-950 from-30% via-brand-950/80 to-brand-900/30" aria-hidden />
        <h1 className="font-display text-[26px] font-extrabold leading-tight sm:text-4xl">
          {editing ? t("titleEditA") : t("titleA")}{" "}
          <span className="bg-gradient-to-r from-fuchsia-400 to-brand-300 bg-clip-text text-transparent">{editing ? t("titleEditB") : t("titleB")}</span>
        </h1>
        <p className="mt-1.5 max-w-xl text-sm text-white/85 sm:text-base">{t(`sub.${step}`)}</p>
      </section>

      <Stepper step={step} event={event} onGo={(s) => event && goTo(event.id, s)} />

      {editing && !event ? (
        <div className="grid min-h-[40vh] place-items-center rounded-2xl bg-white ring-1 ring-ink-100" role="status">
          {error ? (
            <div className="text-center">
              <p className="text-sm text-red-700">{error}</p>
              <button type="button" onClick={load} className="mt-3 text-sm font-semibold text-brand-700 hover:underline">
                {td("retry")}
              </button>
            </div>
          ) : (
            <span className="flex items-center gap-2 text-sm text-ink-500">
              <Loader2 className="size-5 animate-spin text-brand-600" aria-hidden />
              {td("loading")}
            </span>
          )}
        </div>
      ) : step === 1 ? (
        <StepDetails
          event={event}
          onSaved={(saved, next) => {
            setEvent(saved);
            if (next) goTo(saved.id, 2);
            else if (!eventId) router.replace(`/organizer/events/${saved.id}/edit?step=1`);
          }}
        />
      ) : step === 2 && event ? (
        <StepTickets
          event={event}
          onBack={() => goTo(event.id, 1)}
          onSaved={(saved, next) => {
            setEvent(saved);
            if (next) goTo(saved.id, 3);
          }}
        />
      ) : step === 3 && event ? (
        <StepMedia
          event={event}
          onBack={() => goTo(event.id, 2)}
          onSaved={(saved, next) => {
            setEvent(saved);
            if (next) goTo(saved.id, 4);
          }}
        />
      ) : step === 4 && event ? (
        <StepSettings
          event={event}
          onBack={() => goTo(event.id, 3)}
          onGoTo={(s) => goTo(event.id, s)}
          onSaved={(saved, next) => {
            setEvent(saved);
            if (next) goTo(saved.id, 5);
          }}
        />
      ) : (
        <div className="flex flex-col items-center rounded-2xl bg-white px-6 py-14 text-center ring-1 ring-ink-100">
          <span className="grid size-14 place-items-center rounded-2xl bg-brand-50 text-brand-600">
            <Construction className="size-7" aria-hidden />
          </span>
          <h2 className="mt-4 font-display text-xl font-extrabold text-ink-900">{t("soonTitle")}</h2>
          <p className="mt-1 max-w-md text-sm text-ink-500">{t("soonText")}</p>
          {event && (
            <button
              type="button"
              onClick={() => goTo(event.id, 1)}
              className="mt-5 inline-flex h-11 items-center rounded-xl border border-brand-600 px-5 text-sm font-semibold text-brand-700 hover:bg-brand-50"
            >
              {t("prev", { step: t("steps.1") })}
            </button>
          )}
        </div>
      )}
    </div>
  );
}

/** Five numbered steps; done steps show a tick and can be reopened once the draft exists. */
function Stepper({ step, event, onGo }: { step: WizardStep; event: OrgEvent | null; onGo: (s: WizardStep) => void }) {
  const t = useTranslations("dashboard.wizard");
  return (
    <nav aria-label={t("stepOf", { n: step })} className="rounded-2xl bg-white px-3 py-3 shadow-sm ring-1 ring-ink-100 sm:px-5">
      {/* Phones: current step only */}
      <p className="flex items-center justify-between px-1 text-sm sm:hidden">
        <span className="font-semibold text-brand-700">{t(`steps.${step}`)}</span>
        <span className="text-ink-500">{t("stepOf", { n: step })}</span>
      </p>
      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-ink-100 sm:hidden" aria-hidden>
        <div className="h-full rounded-full bg-gradient-to-r from-brand-600 to-fuchsia-500 transition-all" style={{ width: `${(step / 5) * 100}%` }} />
      </div>

      <ol className="hidden items-center sm:flex">
        {WIZARD_STEPS.map((s, i) => {
          const done = s < step;
          const current = s === step;
          const clickable = !!event && !current;
          const inner = (
            <>
              <span
                className={cn(
                  "grid size-9 shrink-0 place-items-center rounded-full text-sm font-bold transition-colors",
                  done && "bg-brand-600 text-white",
                  current && "bg-gradient-to-br from-brand-600 to-fuchsia-600 text-white shadow-[0_6px_16px_rgb(91_33_182/0.35)]",
                  !done && !current && "border-2 border-ink-200 text-ink-500",
                )}
              >
                {done ? <Check className="size-4" strokeWidth={3} aria-hidden /> : s}
              </span>
              <span className={cn("hidden text-sm font-semibold lg:inline", current ? "text-brand-700" : done ? "text-ink-800" : "text-ink-500")}>
                {t(`steps.${s}`)}
              </span>
            </>
          );
          return (
            <li key={s} className={cn("flex items-center", i < 4 && "flex-1")}>
              {clickable ? (
                <button type="button" onClick={() => onGo(s)} className="flex items-center gap-2.5 rounded-full outline-none hover:opacity-80" title={t(`steps.${s}`)}>
                  {inner}
                </button>
              ) : (
                <span className="flex items-center gap-2.5" aria-current={current ? "step" : undefined} title={t(`steps.${s}`)}>
                  {inner}
                </span>
              )}
              {i < 4 && <span className={cn("mx-3 h-0.5 flex-1 rounded-full", done ? "bg-brand-500" : "bg-ink-100")} aria-hidden />}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
