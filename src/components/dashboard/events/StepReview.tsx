"use client";

import { useState } from "react";
import Image from "next/image";
import { useLocale, useTranslations } from "next-intl";
import {
  ArrowLeft,
  CalendarDays,
  Check,
  CircleAlert,
  CircleCheck,
  ClipboardList,
  Copy,
  ExternalLink,
  Eye,
  FileText,
  Image as ImageIcon,
  LayoutDashboard,
  Loader2,
  MapPin,
  Megaphone,
  Pencil,
  Rocket,
  Save,
  Settings2,
  ShieldAlert,
  Ticket,
  Undo2,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { api, ApiError } from "@/lib/api";
import { cn } from "@/lib/cn";
import { categoryStyle } from "@/lib/event-media";
import { formatEventDate, formatFcfa } from "@/lib/format";
import type { OrgEvent, WizardStep } from "@/lib/organizer-events";

const CHECKS = ["details", "future", "tickets", "poster", "sales_window"] as const;
const CHECK_STEP: Record<(typeof CHECKS)[number], WizardStep> = { details: 1, future: 1, tickets: 2, poster: 3, sales_window: 4 };

/** Step 5: everything on one page, with an edit link per part, then publish (or unpublish). */
export function StepReview({
  event,
  onChanged,
  onGoTo,
}: {
  event: OrgEvent;
  onChanged: (e: OrgEvent) => void;
  onGoTo: (step: WizardStep) => void;
}) {
  const t = useTranslations("dashboard.wizard");
  const tr = useTranslations("dashboard.wizard.review");
  const tc = useTranslations("dashboard.wizard.checklist");
  const ts = useTranslations("dashboard.wizard.settings");
  const tcat = useTranslations("categories");
  const locale = useLocale();

  const [busy, setBusy] = useState<"publish" | "unpublish" | null>(null);
  const [notice, setNotice] = useState<{ ok: boolean; text: string } | null>(null);
  const [justPublished, setJustPublished] = useState(false);
  const [copied, setCopied] = useState(false);

  const published = event.status === "published";
  const ready = CHECKS.every((k) => event.checklist[k]);
  const canPublish = ready && event.organizer_verified;
  const title = (locale === "en" && event.title_en) || event.title_fr;
  const style = categoryStyle(event.category);
  const active = event.categories.filter((c) => c.is_active);
  const capacity = active.reduce((s, c) => s + c.quota, 0);
  const pagePath = `/events/${event.slug}`;
  const showPageLink = published && event.visibility !== "private";
  const onOff = (v: boolean | undefined) => (v ? tr("on") : tr("off"));

  async function publish() {
    if (!canPublish || busy) return;
    if (!window.confirm(tr("confirm", { title }))) return;
    setNotice(null);
    setBusy("publish");
    try {
      const res = await api<{ data: OrgEvent }>(`/organizer/events/${event.id}/publish`, { method: "POST", locale });
      onChanged(res.data);
      setJustPublished(true);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      setNotice({ ok: false, text: err instanceof Error && err.message ? err.message : tr("notReady") });
      if (err instanceof ApiError && err.status === 422) {
        // The checklist changed on the server: reload it.
        api<{ data: OrgEvent }>(`/organizer/events/${event.id}`, { locale }).then((r) => onChanged(r.data)).catch(() => {});
      }
    } finally {
      setBusy(null);
    }
  }

  async function unpublish() {
    if (busy || !window.confirm(tr("unpublishConfirm"))) return;
    setNotice(null);
    setBusy("unpublish");
    try {
      const res = await api<{ data: OrgEvent }>(`/organizer/events/${event.id}/unpublish`, { method: "POST", locale });
      onChanged(res.data);
      setJustPublished(false);
      setNotice({ ok: true, text: tr("unpublished") });
    } catch (err) {
      setNotice({ ok: false, text: err instanceof Error ? err.message : "" });
    } finally {
      setBusy(null);
    }
  }

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}${pagePath}`);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      /* clipboard blocked: the link is still visible */
    }
  }

  return (
    <div className="space-y-6">
      {justPublished && published && (
        <section className="flex flex-col gap-4 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-600 p-5 text-white shadow-sm sm:flex-row sm:items-center sm:p-6" role="status">
          <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-white/15">
            <Rocket className="size-6" aria-hidden />
          </span>
          <div className="min-w-0 flex-1">
            <h2 className="font-display text-xl font-extrabold">{tr("doneTitle")}</h2>
            <p className="text-sm text-white/90">{tr("doneText")}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            {showPageLink && (
              <>
                <Link href={pagePath} target="_blank" className="inline-flex h-10 items-center gap-2 rounded-xl bg-white px-4 text-sm font-semibold text-emerald-700 hover:bg-emerald-50">
                  <ExternalLink className="size-4" aria-hidden />
                  {tr("viewPage")}
                </Link>
                <button type="button" onClick={copyLink} className="inline-flex h-10 items-center gap-2 rounded-xl border border-white/60 px-4 text-sm font-semibold text-white hover:bg-white/10">
                  {copied ? <Check className="size-4" aria-hidden /> : <Copy className="size-4" aria-hidden />}
                  {copied ? tr("copied") : tr("copy")}
                </button>
              </>
            )}
            <Link href="/organizer" className="inline-flex h-10 items-center gap-2 rounded-xl border border-white/60 px-4 text-sm font-semibold text-white hover:bg-white/10">
              <LayoutDashboard className="size-4" aria-hidden />
              {tr("dashboard")}
            </Link>
          </div>
        </section>
      )}

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
        <div className="min-w-0 space-y-6">
          <section className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-ink-100 sm:p-6">
            <div className="flex items-start gap-3">
              <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-600">
                <ClipboardList className="size-5" aria-hidden />
              </span>
              <div>
                <h2 className="font-display text-lg font-extrabold leading-tight text-ink-900">{tr("title")}</h2>
                <p className="mt-0.5 text-sm text-ink-500">{tr("sub")}</p>
              </div>
            </div>

            <div className="mt-5 grid grid-cols-1 gap-4 2xl:grid-cols-2">
              {/* Details */}
              <Card icon={FileText} title={tr("details")} onEdit={() => onGoTo(1)} editLabel={tr("edit")}>
                <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-2 text-sm">
                  <Row label={tr("titleLabel")}>{title}</Row>
                  <Row label={tr("category")}>{tcat.has(event.category) ? tcat(event.category) : event.category}</Row>
                  <Row label={tr("date")}>{event.starts_at ? formatEventDate(event.starts_at, locale) : "—"}</Row>
                  <Row label={tr("venue")}>
                    {event.venue_name}, {event.city}
                  </Row>
                  <Row label={tr("languages")}>{event.title_en ? tr("langBoth") : tr("langFr")}</Row>
                </dl>
              </Card>

              {/* Tickets */}
              <Card icon={Ticket} title={tr("tickets")} onEdit={() => onGoTo(2)} editLabel={tr("edit")}>
                {active.length === 0 ? (
                  <p className="text-sm font-medium text-amber-700">{tr("noTickets")}</p>
                ) : (
                  <>
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="text-left text-xs uppercase tracking-wide text-ink-400">
                          <th className="pb-2 font-semibold">{tr("type")}</th>
                          <th className="pb-2 text-right font-semibold">{tr("price")}</th>
                          <th className="pb-2 text-right font-semibold">{tr("quota")}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-ink-100">
                        {active.map((c) => (
                          <tr key={c.id ?? c.name}>
                            <td className="py-2 pr-2 font-medium text-ink-800">{c.name}</td>
                            <td className="whitespace-nowrap py-2 text-right tabular-nums text-ink-700">{c.price === 0 ? tr("free") : formatFcfa(c.price, locale)}</td>
                            <td className="py-2 text-right tabular-nums text-ink-700">{c.quota.toLocaleString(locale === "en" ? "en-US" : "fr-FR")}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                    <p className="mt-2 text-right text-xs font-semibold text-ink-500">{tr("total", { count: capacity.toLocaleString(locale === "en" ? "en-US" : "fr-FR") })}</p>
                  </>
                )}
              </Card>

              {/* Media */}
              <Card icon={ImageIcon} title={tr("media")} onEdit={() => onGoTo(3)} editLabel={tr("edit")}>
                <div className="flex gap-2">
                  {event.poster_url ? (
                    <span className="relative h-16 w-28 shrink-0 overflow-hidden rounded-lg bg-ink-100">
                      <Image src={event.poster_url} alt="" fill sizes="112px" className="object-cover" unoptimized />
                    </span>
                  ) : (
                    <span className="grid h-16 w-28 shrink-0 place-items-center rounded-lg border-2 border-dashed border-amber-300 text-xs font-semibold text-amber-700">{tr("missing")}</span>
                  )}
                  {event.gallery.slice(0, 2).map((g) => (
                    <span key={g.url} className="relative size-16 shrink-0 overflow-hidden rounded-lg bg-ink-100">
                      <Image src={g.url} alt="" fill sizes="64px" className="object-cover" unoptimized />
                    </span>
                  ))}
                  {event.gallery.length > 2 && <span className="grid size-16 shrink-0 place-items-center rounded-lg bg-brand-50 text-sm font-bold text-brand-700">+{event.gallery.length - 2}</span>}
                </div>
                <ul className="mt-3 space-y-1.5 text-sm">
                  <Bullet ok={!!event.poster_url}>
                    {tr("poster")} · {event.poster_url ? tr("added") : tr("missing")}
                  </Bullet>
                  <Bullet ok={event.gallery.length > 0} soft>
                    {tr("photos", { count: event.gallery.length })}
                  </Bullet>
                  <Bullet ok={!!event.video_url} soft>
                    {tr("video")} · {event.video_url ? tr("added") : tr("none")}
                  </Bullet>
                  <Bullet ok={event.highlights.length > 0} soft>
                    {tr("highlights", { count: event.highlights.length })} · {tr("speakers", { count: event.speakers.length })} · {tr("faqs", { count: event.faqs.length })}
                  </Bullet>
                </ul>
              </Card>

              {/* Settings */}
              <Card icon={Settings2} title={tr("settings")} onEdit={() => onGoTo(4)} editLabel={tr("edit")}>
                <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-2 text-sm">
                  <Row label={tr("visibility")}>{ts(event.visibility)}</Row>
                  <Row label={tr("maxPerOrder")}>{event.max_tickets_per_order}</Row>
                  <Row label={tr("salesPeriod")}>
                    {event.sales_start ? formatEventDate(event.sales_start, locale) : tr("salesOpen")} → {event.sales_end ? formatEventDate(event.sales_end, locale) : tr("salesClose")}
                  </Row>
                  <Row label={tr("refunds")}>{onOff(event.options.refunds_enabled)}</Row>
                  <Row label={tr("transfers")}>{onOff(event.options.transfers_enabled)}</Row>
                  <Row label={tr("reminders")}>{onOff(event.options.reminders_enabled)}</Row>
                </dl>
              </Card>
            </div>
          </section>

          {/* Ready banner */}
          {!published && (
            <section className={cn("flex flex-col gap-4 rounded-2xl p-5 ring-1 sm:flex-row sm:items-center sm:p-6", canPublish ? "bg-brand-50/70 ring-brand-100" : "bg-amber-50 ring-amber-200")}>
              <span className={cn("grid size-12 shrink-0 place-items-center rounded-2xl", canPublish ? "bg-brand-100 text-brand-700" : "bg-amber-100 text-amber-700")}>
                {event.organizer_verified ? <Megaphone className="size-6" aria-hidden /> : <ShieldAlert className="size-6" aria-hidden />}
              </span>
              <div className="min-w-0 flex-1">
                <h2 className="font-display text-lg font-extrabold text-ink-900">{tr("readyTitle")}</h2>
                <p className="text-sm text-ink-600">{!event.organizer_verified ? tr("notVerified") : ready ? tr("readyText") : tr("notReady")}</p>
              </div>
              {canPublish && (
                <span className="inline-flex items-center gap-2 self-start rounded-xl bg-emerald-50 px-3.5 py-2 text-sm font-semibold text-emerald-700 ring-1 ring-emerald-200 sm:self-center">
                  <CircleCheck className="size-5" aria-hidden />
                  {tr("allSet")}
                </span>
              )}
            </section>
          )}
        </div>

        {/* Preview and checklist */}
        <aside className="min-w-0 space-y-6 xl:sticky xl:top-24 xl:self-start">
          <section className="overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-ink-100">
            <h2 className="flex items-center gap-2 px-5 pt-5 font-display text-base font-extrabold text-ink-900">
              <Eye className="size-5 text-brand-600" aria-hidden />
              {tr("preview")}
            </h2>
            <div className="p-4">
              <div className={cn("relative aspect-[16/9] overflow-hidden rounded-xl bg-gradient-to-br", style.bg)}>
                {event.poster_url ? (
                  <Image src={event.poster_url} alt="" fill sizes="340px" className="object-cover" unoptimized />
                ) : style.image ? (
                  <Image src={style.image} alt="" fill sizes="340px" className="object-cover opacity-60" />
                ) : null}
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/10 to-transparent" aria-hidden />
                <span className={cn("absolute right-2.5 top-2.5 rounded-full px-2 py-0.5 text-[11px] font-semibold", published ? "bg-emerald-500 text-white" : "bg-white/90 text-ink-700")}>
                  {published ? tr("publishedTitle") : t("draft")}
                </span>
                <p className="absolute inset-x-3 bottom-2.5 line-clamp-2 font-display text-base font-extrabold leading-tight text-white">{title}</p>
              </div>
              <ul className="mt-3 space-y-1.5 text-sm text-ink-600">
                {event.starts_at && (
                  <li className="flex items-center gap-2">
                    <CalendarDays className="size-4 shrink-0 text-brand-500" aria-hidden />
                    {formatEventDate(event.starts_at, locale)}
                  </li>
                )}
                <li className="flex items-center gap-2">
                  <MapPin className="size-4 shrink-0 text-brand-500" aria-hidden />
                  <span className="truncate">{event.venue_name}</span>
                </li>
                <li className="flex items-center gap-2">
                  <Ticket className="size-4 shrink-0 text-brand-500" aria-hidden />
                  <span>
                    {ts("ticketTypes", { count: active.length })}
                    {event.price_from !== null && active.length > 0 && <span className="text-ink-400"> · {event.price_from === 0 ? tr("free") : tr("priceFrom", { price: formatFcfa(event.price_from, locale) })}</span>}
                  </span>
                </li>
              </ul>
              {showPageLink && (
                <Link href={pagePath} target="_blank" className="mt-4 inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl border border-brand-600 text-sm font-semibold text-brand-700 hover:bg-brand-50">
                  <ExternalLink className="size-4" aria-hidden />
                  {tr("viewPage")}
                </Link>
              )}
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
                const ok = !!event.checklist[k];
                return (
                  <li key={k} className="flex items-center gap-2.5 text-sm">
                    {ok ? <CircleCheck className="size-5 shrink-0 text-emerald-600" aria-hidden /> : <CircleAlert className="size-5 shrink-0 text-amber-500" aria-hidden />}
                    <span className={cn("flex-1", ok ? "text-ink-700" : "font-medium text-ink-900")}>{tc(k)}</span>
                    {!ok && (
                      <button type="button" onClick={() => onGoTo(CHECK_STEP[k])} className="text-xs font-semibold text-brand-700 hover:text-brand-800">
                        {tc("fix")}
                      </button>
                    )}
                  </li>
                );
              })}
            </ul>
          </section>
        </aside>
      </div>

      {notice && (
        <p role={notice.ok ? "status" : "alert"} className={cn("rounded-xl px-4 py-3 text-sm font-medium", notice.ok ? "bg-emerald-50 text-emerald-800" : "bg-red-50 text-red-700")}>
          {notice.text}
        </p>
      )}

      {published ? (
        <div className="flex flex-col gap-4 rounded-2xl bg-white p-5 shadow-sm ring-1 ring-ink-100 sm:flex-row sm:items-center">
          <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-emerald-50 text-emerald-600">
            <CircleCheck className="size-6" aria-hidden />
          </span>
          <div className="min-w-0 flex-1">
            <p className="font-semibold text-ink-900">{tr("publishedTitle")}</p>
            {event.published_at && <p className="text-sm text-ink-500">{tr("publishedText", { date: formatEventDate(event.published_at, locale) })}</p>}
          </div>
          <button
            type="button"
            onClick={unpublish}
            disabled={!!busy}
            className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-ink-200 px-5 text-sm font-semibold text-ink-700 transition-colors hover:border-red-300 hover:text-red-600 disabled:opacity-60"
          >
            {busy === "unpublish" ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <Undo2 className="size-4" aria-hidden />}
            {tr("unpublish")}
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-[auto_auto_1fr]">
          <button
            type="button"
            onClick={() => onGoTo(4)}
            disabled={!!busy}
            className="inline-flex h-12 items-center justify-center gap-2 rounded-xl border border-ink-200 bg-white px-5 text-sm font-semibold text-ink-700 transition-colors hover:border-brand-300 hover:text-brand-700 disabled:opacity-60"
          >
            <ArrowLeft className="size-4" aria-hidden />
            {t("prev", { step: t("steps.4") })}
          </button>
          <button
            type="button"
            onClick={() => setNotice({ ok: true, text: tr("draftSaved") })}
            disabled={!!busy}
            className="inline-flex h-12 items-center justify-center gap-2 rounded-xl border border-brand-600 bg-white px-5 text-sm font-semibold text-brand-700 transition-colors hover:bg-brand-50 disabled:opacity-60"
          >
            <Save className="size-4" aria-hidden />
            {t("saveDraft")}
          </button>
          <button
            type="button"
            onClick={publish}
            disabled={!canPublish || !!busy}
            className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-brand-600 to-purple-600 px-6 text-sm font-semibold text-white shadow-[0_10px_24px_rgb(91_33_182/0.25)] transition hover:shadow-[0_14px_30px_rgb(91_33_182/0.32)] disabled:cursor-not-allowed disabled:opacity-50 disabled:shadow-none"
          >
            {busy === "publish" ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <Rocket className="size-4" aria-hidden />}
            {busy === "publish" ? tr("publishing") : tr("publish")}
          </button>
        </div>
      )}
    </div>
  );
}

function Card({ icon: Icon, title, onEdit, editLabel, children }: { icon: LucideIcon; title: string; onEdit: () => void; editLabel: string; children: React.ReactNode }) {
  return (
    <section className="min-w-0 rounded-xl border border-ink-200 p-4">
      <div className="mb-3 flex items-center justify-between gap-3">
        <h3 className="flex items-center gap-2 font-display text-base font-extrabold text-ink-900">
          <Icon className="size-5 text-brand-600" aria-hidden />
          {title}
        </h3>
        <button
          type="button"
          onClick={onEdit}
          className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-brand-200 px-3 text-xs font-semibold text-brand-700 transition-colors hover:border-brand-400 hover:bg-brand-50"
        >
          <Pencil className="size-3.5" aria-hidden />
          {editLabel}
        </button>
      </div>
      {children}
    </section>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <>
      <dt className="text-ink-500">{label}</dt>
      <dd className="min-w-0 break-words font-medium text-ink-800">{children}</dd>
    </>
  );
}

function Bullet({ ok, soft, children }: { ok: boolean; soft?: boolean; children: React.ReactNode }) {
  return (
    <li className="flex items-start gap-2 text-ink-700">
      {ok ? (
        <CircleCheck className="mt-0.5 size-4 shrink-0 text-emerald-600" aria-hidden />
      ) : (
        <CircleAlert className={cn("mt-0.5 size-4 shrink-0", soft ? "text-ink-300" : "text-amber-500")} aria-hidden />
      )}
      <span>{children}</span>
    </li>
  );
}
