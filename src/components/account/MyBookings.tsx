"use client";

// Screen 16: the buyer's bookings (upcoming, past, cancelled) with PDF download, ticket page and resend.
import { useCallback, useEffect, useState } from "react";
import Image from "next/image";
import { useLocale, useTranslations } from "next-intl";
import { QRCodeSVG } from "qrcode.react";
import {
  AlertTriangle,
  BellRing,
  CalendarCheck,
  CalendarDays,
  CalendarPlus,
  Check,
  Clock,
  Copy,
  Download,
  History,
  Loader2,
  Mail,
  MapPin,
  ShieldCheck,
  Ticket,
  XCircle,
  type LucideIcon,
} from "lucide-react";
import { Link } from "@/i18n/navigation";
import { buttonClasses } from "@/components/ui/Button";
import { api, ApiError, API_URL } from "@/lib/api";
import { cn } from "@/lib/cn";
import { formatEventDate, formatEventTime, formatFcfa } from "@/lib/format";
import heroImage from "../../../public/images/event-hero-concert.jpg";

type Tab = "upcoming" | "past" | "cancelled";
type Booking = {
  reference: string;
  key: string;
  status: "upcoming" | "past" | "cancelled" | "refunded";
  event: { slug: string; title: string; starts_at: string; ends_at: string | null; venue_name: string; city: string; poster_url: string | null };
  items: { name: string; quantity: number }[];
  tickets_count: number;
  total: number;
  qr: string | null;
};
type Page = { data: Booking[]; meta: { current_page: number; last_page: number; total: number; counts: Record<Tab, number> } };

const TABS: { key: Tab; icon: LucideIcon }[] = [
  { key: "upcoming", icon: CalendarCheck },
  { key: "past", icon: History },
  { key: "cancelled", icon: XCircle },
];
const PERK_ICONS = [Download, BellRing, CalendarPlus, ShieldCheck];

export function MyBookings() {
  const t = useTranslations("account.bookings");
  const locale = useLocale();
  const [tab, setTab] = useState<Tab>("upcoming");
  const [page, setPage] = useState(1);
  const [data, setData] = useState<Page | null>(null);
  const [error, setError] = useState(false);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    setError(false);
    try {
      setData(await api<Page>(`/me/orders?tab=${tab}&page=${page}`, { locale }));
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  }, [tab, page, locale]);

  useEffect(() => {
    load();
  }, [load]);

  const counts = data?.meta.counts;
  const perks = t.raw("perks") as { t: string; d: string }[];

  return (
    <div className="space-y-6">
      <section className="relative isolate overflow-hidden rounded-2xl bg-brand-950 px-6 py-8 sm:px-8 sm:py-10">
        <Image src={heroImage} alt="" priority placeholder="blur" fill sizes="(min-width: 1024px) 900px, 100vw" className="-z-10 object-cover object-[70%_center]" />
        <div className="absolute inset-0 -z-10 bg-gradient-to-r from-brand-950 from-25% via-brand-950/75 to-brand-950/20" aria-hidden />
        <h1 className="font-display text-3xl font-extrabold tracking-tight text-white sm:text-4xl">{t("title")}</h1>
        <p className="mt-2 max-w-lg text-brand-100">{t("sub")}</p>
      </section>

      <div role="tablist" className="grid grid-cols-3 gap-1 rounded-2xl border border-ink-100 bg-white p-1.5 shadow-sm">
        {TABS.map(({ key, icon: Icon }) => (
          <button
            key={key}
            type="button"
            role="tab"
            aria-selected={tab === key}
            onClick={() => { setTab(key); setPage(1); }}
            className={cn(
              "flex h-11 items-center justify-center gap-1.5 rounded-xl px-1.5 text-[13px] font-semibold transition-colors sm:h-12 sm:gap-2 sm:px-2 sm:text-[15px]",
              tab === key ? "bg-brand-600 text-white shadow-sm" : "text-ink-700 hover:bg-brand-50 hover:text-brand-700",
            )}
          >
            <Icon className="hidden size-5 sm:block" aria-hidden />
            <span className="truncate">{t(`tabs.${key}`)}</span>
            {counts && (
              <span className={cn("rounded-full px-1.5 text-xs tabular-nums", tab === key ? "bg-white/20" : "bg-ink-100 text-ink-600")}>{counts[key]}</span>
            )}
          </button>
        ))}
      </div>

      {loading && !data ? (
        <div className="flex justify-center rounded-2xl bg-white p-10 shadow-sm">
          <Loader2 className="size-6 animate-spin text-brand-500" aria-hidden />
        </div>
      ) : error ? (
        <div className="rounded-2xl border border-red-100 bg-white p-6 text-center shadow-sm">
          <p className="text-ink-700">{t("error")}</p>
          <button type="button" onClick={load} className={buttonClasses("outline", "sm", "mt-4")}>{t("retry")}</button>
        </div>
      ) : data && data.data.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-ink-200 bg-white p-10 text-center">
          <Ticket className="mx-auto size-10 text-brand-300" aria-hidden />
          <p className="mt-3 font-semibold text-ink-800">{t(`empty.${tab}`)}</p>
          <Link href="/events" className={buttonClasses("primary", "md", "mt-5")}>{t("emptyCta")}</Link>
        </div>
      ) : (
        <ul className={cn("space-y-4 transition-opacity", loading && "opacity-60")}>
          {data?.data.map((b) => <BookingCard key={b.reference} booking={b} locale={locale} />)}
        </ul>
      )}

      {data && data.meta.last_page > 1 && (
        <nav className="flex items-center justify-between gap-3 text-sm" aria-label="Pagination">
          <button type="button" disabled={page <= 1} onClick={() => setPage((p) => p - 1)} className={buttonClasses("outline", "sm")}>{t("prev")}</button>
          <span className="text-ink-600">{t("page", { page: data.meta.current_page, last: data.meta.last_page })}</span>
          <button type="button" disabled={page >= data.meta.last_page} onClick={() => setPage((p) => p + 1)} className={buttonClasses("outline", "sm")}>{t("next")}</button>
        </nav>
      )}

      <ul className="grid gap-4 rounded-2xl border border-ink-100 bg-white p-5 shadow-sm sm:grid-cols-2 xl:grid-cols-4">
        {perks.map((p, i) => {
          const Icon = PERK_ICONS[i] ?? ShieldCheck;
          return (
            <li key={p.t} className="flex items-start gap-3">
              <Icon className="size-7 shrink-0 text-brand-600" strokeWidth={1.6} aria-hidden />
              <span>
                <span className="block text-sm font-bold text-ink-900">{p.t}</span>
                <span className="block text-xs text-ink-600">{p.d}</span>
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function BookingCard({ booking: b, locale }: { booking: Booking; locale: string }) {
  const t = useTranslations("account.bookings");
  const [copied, setCopied] = useState(false);
  const [resend, setResend] = useState<{ busy: boolean; msg?: string; ok?: boolean }>({ busy: false });
  const cancelled = b.status === "cancelled" || b.status === "refunded";
  const ticketsUrl = `/orders/${b.reference}/success?key=${b.key}`;

  const badge = {
    upcoming: "bg-emerald-50 text-emerald-700",
    past: "bg-ink-100 text-ink-600",
    cancelled: "bg-red-50 text-red-700",
    refunded: "bg-amber-50 text-amber-700",
  }[b.status];

  function copy() {
    navigator.clipboard?.writeText(b.reference).then(() => {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    });
  }

  async function resendEmail() {
    setResend({ busy: true });
    try {
      await api(`/orders/${b.reference}/resend?key=${b.key}`, { method: "POST", locale });
      setResend({ busy: false, ok: true, msg: t("resent") });
    } catch (e) {
      setResend({ busy: false, ok: false, msg: e instanceof ApiError && e.status === 429 ? t("resendLimit") : t("resendError") });
    }
  }

  return (
    <li className="grid gap-4 rounded-2xl border border-ink-100 bg-white p-4 shadow-sm sm:p-5 lg:grid-cols-[minmax(0,1fr)_auto] xl:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)_auto_auto] xl:items-center">
      {/* Event */}
      <div className="flex min-w-0 gap-4">
        <div className="relative h-24 w-28 shrink-0 overflow-hidden rounded-xl bg-brand-100 sm:h-28 sm:w-36 xl:h-24 xl:w-28 2xl:h-28 2xl:w-36">
          {b.event.poster_url ? (
            <Image src={b.event.poster_url} alt="" fill sizes="160px" className="object-cover" />
          ) : (
            <Ticket className="absolute inset-0 m-auto size-9 text-brand-400" aria-hidden />
          )}
        </div>
        <div className="min-w-0">
          <span className={cn("inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-xs font-semibold", badge)}>
            <CalendarDays className="size-3.5" aria-hidden />
            {t(`status.${b.status}`)}
          </span>
          <Link href={`/events/${b.event.slug}`} className="mt-1.5 line-clamp-2 block font-bold text-ink-900 hover:text-brand-700">
            {b.event.title}
          </Link>
          <p className="mt-1 flex items-center gap-1.5 text-sm text-ink-600">
            <CalendarDays className="size-4 shrink-0 text-brand-600" aria-hidden />
            {formatEventDate(b.event.starts_at, locale, false)}
          </p>
          <p className="mt-0.5 flex items-center gap-1.5 text-sm text-ink-600">
            <Clock className="size-4 shrink-0 text-brand-600" aria-hidden />
            {formatEventTime(b.event.starts_at, locale)}
          </p>
          <p className="mt-0.5 flex items-start gap-1.5 text-sm text-ink-600">
            <MapPin className="mt-0.5 size-4 shrink-0 text-brand-600" aria-hidden />
            <span className="line-clamp-2">{b.event.venue_name}, {b.event.city}</span>
          </p>
        </div>
      </div>

      {/* Order */}
      <dl className="grid grid-cols-2 gap-3 border-t sm:grid-cols-3 border-ink-100 pt-4 text-sm lg:col-span-2 xl:col-span-1 xl:block xl:space-y-2 xl:border-l xl:border-t-0 xl:pl-5 xl:pt-0">
        <div className="col-span-2 sm:col-span-1">
          <dt className="text-xs text-ink-500">{t("reference")}</dt>
          <dd className="flex items-center gap-1 whitespace-nowrap font-mono font-bold text-ink-900">
            {b.reference}
            <button type="button" onClick={copy} className="rounded p-1 text-brand-600 hover:bg-brand-50" aria-label={t("copy")} title={copied ? t("copied") : t("copy")}>
              {copied ? <Check className="size-3.5" aria-hidden /> : <Copy className="size-3.5" aria-hidden />}
            </button>
          </dd>
        </div>
        <div>
          <dt className="text-xs text-ink-500">{t("tickets")}</dt>
          <dd className="font-medium text-ink-800">{b.items.map((i) => `${i.quantity} × ${i.name}`).join(", ")}</dd>
        </div>
        <div>
          <dt className="text-xs text-ink-500">{t("total")}</dt>
          <dd className="text-base font-extrabold text-brand-700">{b.total > 0 ? formatFcfa(b.total, locale) : t("free")}</dd>
        </div>
      </dl>

      {/* QR preview or cancelled note */}
      {cancelled ? (
        <p className="flex items-start gap-2 rounded-xl bg-red-50 p-3 text-sm text-red-700 lg:col-span-2 xl:col-span-1 xl:max-w-[11rem]">
          <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden />
          {t("cancelledNote")}
        </p>
      ) : (
        b.qr && (
          <div className="hidden justify-center xl:flex">
            <div className="rounded-xl border border-brand-100 bg-brand-50/60 p-2.5">
              <div className="rounded-lg bg-white p-1.5">
                <QRCodeSVG value={b.qr} size={88} level="M" role="img" aria-label={t("qrAlt", { ref: b.reference })} />
              </div>
            </div>
          </div>
        )
      )}

      {/* Actions */}
      {!cancelled && (
        <div className="flex flex-col gap-2 sm:flex-row lg:col-span-2 xl:col-span-1 xl:w-52 xl:flex-col">
          <a href={`${API_URL}/orders/${b.reference}/tickets.pdf?key=${b.key}`} download className={buttonClasses("primary", "sm", "sm:flex-1 xl:flex-none")}>
            <Download className="size-4" aria-hidden />
            {t("download")}
          </a>
          <Link href={ticketsUrl} className={buttonClasses("outline", "sm", "sm:flex-1 xl:flex-none")}>{t("view")}</Link>
          <button type="button" onClick={resendEmail} disabled={resend.busy || resend.ok} className={buttonClasses("outline", "sm", "sm:flex-1 xl:flex-none")}>
            {resend.busy ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <Mail className="size-4" aria-hidden />}
            {t("resend")}
          </button>
          {resend.msg && <p role="status" className={cn("text-center text-xs", resend.ok ? "text-emerald-700" : "text-red-600")}>{resend.msg}</p>}
        </div>
      )}
    </li>
  );
}
