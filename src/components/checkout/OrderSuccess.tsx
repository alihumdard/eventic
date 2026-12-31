"use client";

// Screen 15: booking confirmation. Shows the order and its QR e-tickets (EVT1.<code>.<signature>).
import { useEffect, useState } from "react";
import Image from "next/image";
import { useLocale, useTranslations } from "next-intl";
import { QRCodeSVG } from "qrcode.react";
import {
  AlertTriangle,
  BellRing,
  CalendarDays,
  CalendarPlus,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Loader2,
  MapPin,
  Printer,
  Download,
  Mail,
  QrCode,
  Smartphone,
  Ticket,
  Wallet,
} from "lucide-react";
import { Link } from "@/i18n/navigation";
import { buttonClasses } from "@/components/ui/Button";
import { PAYMENT_PROVIDERS } from "@/components/PaymentLogos";
import { api, ApiError, API_URL } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { cn } from "@/lib/cn";
import { formatEventDate, formatEventTime, formatFcfa } from "@/lib/format";
import heroImage from "../../../public/images/event-hero-concert.jpg";

type Order = {
  reference: string;
  key: string;
  status: "pending" | "paid" | "expired" | "failed" | "cancelled" | "refunded";
  event: {
    slug: string;
    title: string;
    starts_at: string;
    ends_at: string | null;
    venue_name: string;
    venue_address: string | null;
    city: string;
    poster_url: string | null;
  };
  buyer: { name: string; email: string };
  items: { name: string; quantity: number }[];
  total: number;
  paid_at: string | null;
  payment: { provider: string; reference: string } | null;
  tickets: { code: string; qr: string; category: string; seat_no: string | null; holder_name: string | null; status: string }[];
};

export function OrderSuccess({ reference, accessKey }: { reference: string; accessKey: string }) {
  const t = useTranslations("orderSuccess");
  const tc = useTranslations("checkout");
  const locale = useLocale();
  const { user } = useAuth();
  const [order, setOrder] = useState<Order | null>(null);
  const [failed, setFailed] = useState(false);
  const [copied, setCopied] = useState(false);
  const [resend, setResend] = useState<{ busy: boolean; ok?: string; error?: string }>({ busy: false });

  useEffect(() => {
    api<{ data: Order }>(`/orders/${encodeURIComponent(reference)}?key=${encodeURIComponent(accessKey)}`, { locale })
      .then((r) => setOrder(r.data))
      .catch(() => setFailed(true));
  }, [reference, accessKey, locale]);

  const paid = order?.status === "paid";

  // Back from the provider's page (Wave) before its callback arrived: ask again until it is decided.
  const pending = order?.status === "pending";
  useEffect(() => {
    if (!pending) return;
    const id = window.setInterval(() => {
      api<{ data: Order }>(`/orders/${encodeURIComponent(reference)}?key=${encodeURIComponent(accessKey)}`, { locale })
        .then((r) => setOrder(r.data))
        .catch(() => {});
    }, 4000);
    return () => window.clearInterval(id);
  }, [pending, reference, accessKey, locale]);

  async function resendEmail() {
    if (!order) return;
    setResend({ busy: true });
    try {
      const r = await api<{ message: string }>(`/orders/${order.reference}/resend?key=${order.key}`, { method: "POST", locale });
      setResend({ busy: false, ok: r.message });
    } catch (e) {
      setResend({ busy: false, error: e instanceof ApiError && e.status === 429 ? t("resendLimit") : t("resendError") });
    }
  }

  function copy() {
    if (!order) return;
    navigator.clipboard?.writeText(order.reference).then(() => {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    });
  }

  function addToCalendar() {
    if (!order) return;
    const e = order.event;
    const stamp = (iso: string) => new Date(iso).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
    const end = e.ends_at ?? new Date(new Date(e.starts_at).getTime() + 3 * 3600_000).toISOString();
    const esc = (s: string) => s.replace(/[\\,;]/g, (m) => `\\${m}`).replace(/\n/g, "\\n");
    const ics = [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//EvenTIC//FR",
      "BEGIN:VEVENT",
      `UID:${order.reference}@eventic`,
      `DTSTAMP:${stamp(new Date().toISOString())}`,
      `DTSTART:${stamp(e.starts_at)}`,
      `DTEND:${stamp(end)}`,
      `SUMMARY:${esc(e.title)}`,
      `LOCATION:${esc([e.venue_name, e.venue_address, e.city].filter(Boolean).join(", "))}`,
      `DESCRIPTION:${esc(`${t("reference")}: ${order.reference}`)}`,
      "END:VEVENT",
      "END:VCALENDAR",
    ].join("\r\n");
    const url = URL.createObjectURL(new Blob([ics], { type: "text/calendar" }));
    const a = Object.assign(document.createElement("a"), { href: url, download: `${e.slug}.ics` });
    a.click();
    URL.revokeObjectURL(url);
  }

  const providerLabel = order?.payment ? PAYMENT_PROVIDERS.find((p) => p.key === order.payment?.provider)?.label ?? order.payment.provider : null;
  const steps = [tc("steps.1"), tc("steps.2"), tc("steps.3"), t("step4")];

  return (
    <div className="bg-ink-50/60 pb-16 print:bg-white print:pb-0">
      <section className="relative isolate overflow-hidden bg-brand-950 print:hidden">
        <Image src={heroImage} alt="" priority placeholder="blur" fill sizes="100vw" className="-z-10 object-cover object-[70%_center]" />
        <div
          className="absolute inset-0 -z-10 bg-gradient-to-b from-brand-950/80 via-brand-950/70 to-brand-950/90 lg:bg-gradient-to-r lg:from-brand-950 lg:from-30% lg:via-brand-950/70 lg:to-brand-950/20"
          aria-hidden
        />
        <div className="container-page pb-20 pt-8 sm:pb-24 sm:pt-10">
          <h1 className="font-display text-[32px] font-extrabold leading-[1.1] tracking-tight text-white sm:text-5xl">
            {paid || !order ? (
              <>
                {t("titleA")}{" "}
                <span className="bg-gradient-to-r from-fuchsia-400 via-brand-400 to-violet-300 bg-clip-text text-transparent">{t("titleB")}</span>
              </>
            ) : order.status === "pending" ? (
              t("pendingTitle")
            ) : (
              t("expiredTitle")
            )}
          </h1>
          {paid && <p className="mt-3 max-w-xl text-base leading-relaxed text-brand-100">{t("sub", { email: order.buyer.email })}</p>}
        </div>
      </section>

      <div className="container-page relative z-10 -mt-10 sm:-mt-12 print:mt-0">
        {paid && (
          <ol className="mx-auto flex max-w-4xl items-center gap-2 rounded-2xl bg-white px-4 py-3.5 shadow-lg shadow-brand-950/10 ring-1 ring-ink-100 sm:gap-3 sm:px-8 sm:py-4 print:hidden">
            {steps.map((label, i) => (
              <li key={label} className={cn("flex items-center gap-2 sm:gap-3", i < steps.length - 1 && "flex-1")}>
                <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-brand-600 text-sm font-bold text-white">
                  {i < steps.length - 1 ? <Check className="size-4" aria-hidden /> : 4}
                </span>
                <span className={cn("text-sm font-semibold", i === steps.length - 1 ? "text-brand-700" : "hidden text-ink-700 md:inline")}>{label}</span>
                {i < steps.length - 1 && <span className="h-0.5 flex-1 rounded bg-brand-600" aria-hidden />}
              </li>
            ))}
          </ol>
        )}

        {!order && !failed && (
          <div className="flex items-center justify-center gap-3 rounded-2xl bg-white p-10 text-ink-500 shadow-sm">
            <Loader2 className="size-5 animate-spin" aria-hidden />
            {t("loading")}
          </div>
        )}

        {(failed || (order && !paid)) && (
          <div className="mx-auto max-w-2xl rounded-2xl border border-ink-100 bg-white p-6 shadow-sm sm:p-8">
            <AlertTriangle className="size-8 text-amber-500" aria-hidden />
            <h2 className="mt-3 text-xl font-bold text-ink-900">
              {failed ? t("notFound") : order?.status === "pending" ? t("pendingTitle") : t("expiredTitle")}
            </h2>
            <p className="mt-2 text-ink-600">
              {failed ? t("notFoundText") : order?.status === "pending" ? t("pendingText") : t("expiredText")}
            </p>
            <div className="mt-5 flex flex-wrap gap-3">
              {order?.status === "pending" && (
                <Link href={`/checkout/${order.event.slug}`} className={buttonClasses("primary")}>{t("backToCheckout")}</Link>
              )}
              {order ? (
                <Link href={`/events/${order.event.slug}`} className={buttonClasses("outline")}>{t("backToEvent")}</Link>
              ) : (
                <Link href="/events" className={buttonClasses("outline")}>{t("browse")}</Link>
              )}
            </div>
          </div>
        )}

        {order && paid && (
          <div className="mt-6 grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_420px] lg:gap-8 print:mt-0 print:block">
            <div className="space-y-6 print:hidden">
              <section className="rounded-2xl border border-ink-100 bg-white p-6 text-center shadow-sm sm:p-8">
                <span className="mx-auto flex size-20 items-center justify-center rounded-full bg-emerald-100">
                  <CheckCircle2 className="size-12 text-emerald-600" strokeWidth={2.2} aria-hidden />
                </span>
                <h2 className="mt-4 font-display text-2xl font-extrabold text-ink-900 sm:text-3xl">{t("confirmed")}</h2>
                <p className="mx-auto mt-2 max-w-md text-ink-600">{t("thanks")}</p>

                <div className="mx-auto mt-6 flex max-w-md flex-wrap items-center justify-center gap-x-4 gap-y-1 rounded-xl border border-brand-100 bg-brand-50/60 px-4 py-3">
                  <span className="text-sm font-semibold text-ink-700">{t("reference")}</span>
                  <span className="flex items-center gap-2">
                    <span className="font-mono text-lg font-extrabold tracking-wide text-brand-700">{order.reference}</span>
                    <button
                      type="button"
                      onClick={copy}
                      className="flex size-8 items-center justify-center rounded-md text-brand-600 hover:bg-brand-100"
                      aria-label={t("copy")}
                      title={copied ? t("copied") : t("copy")}
                    >
                      {copied ? <Check className="size-4" aria-hidden /> : <Copy className="size-4" aria-hidden />}
                    </button>
                  </span>
                </div>

                <dl className="mt-6 grid gap-4 text-left sm:grid-cols-3 sm:divide-x sm:divide-ink-100">
                  <Stat icon={CalendarDays} label={t("bookedOn")} value={order.paid_at ? formatEventDate(order.paid_at, locale, false) : "—"} />
                  <Stat icon={Smartphone} label={t("method")} value={providerLabel ?? t("free")} />
                  <Stat icon={Wallet} label={t("totalPaid")} value={formatFcfa(order.total, locale)} strong />
                </dl>
              </section>

              <section className="rounded-2xl border border-ink-100 bg-white p-5 shadow-sm sm:p-6">
                <h2 className="flex items-center gap-2 text-lg font-bold text-ink-900">
                  <CalendarDays className="size-5 text-brand-600" aria-hidden />
                  {t("next")}
                </h2>
                <ul className="mt-4 grid gap-3 sm:grid-cols-3">
                  <NextTile icon={QrCode} title={t("nextTicket")} text={t("nextTicketText")} />
                  <NextTile icon={BellRing} title={t("nextEmail")} text={t("nextEmailText")} />
                  <li>
                    <button
                      type="button"
                      onClick={addToCalendar}
                      className="flex h-full w-full items-start gap-3 rounded-xl border border-ink-100 bg-ink-50/50 p-4 text-left transition-colors hover:border-brand-300 hover:bg-brand-50"
                    >
                      <CalendarPlus className="size-6 shrink-0 text-brand-600" aria-hidden />
                      <span>
                        <span className="block text-sm font-bold text-ink-900">{t("nextCalendar")}</span>
                        <span className="mt-0.5 block text-xs text-ink-600">{t("nextCalendarText")}</span>
                      </span>
                    </button>
                  </li>
                </ul>
              </section>
            </div>

            <aside className="rounded-2xl border border-ink-100 bg-white p-5 shadow-sm sm:p-6 print:border-0 print:p-0 print:shadow-none">
              <h2 className="flex items-center gap-2 text-lg font-bold text-ink-900">
                <Ticket className="size-5 text-brand-600" aria-hidden />
                {t("yourTickets")}
              </h2>
              <div className="mt-4 flex gap-3">
                <div className="relative size-20 shrink-0 overflow-hidden rounded-xl bg-brand-100 sm:size-24">
                  {order.event.poster_url ? (
                    <Image src={order.event.poster_url} alt="" fill sizes="96px" className="object-cover" />
                  ) : (
                    <Ticket className="absolute inset-0 m-auto size-8 text-brand-400" aria-hidden />
                  )}
                </div>
                <div className="min-w-0 text-sm">
                  <p className="line-clamp-2 font-bold text-ink-900">{order.event.title}</p>
                  <p className="mt-1 flex items-center gap-1.5 text-ink-600">
                    <CalendarDays className="size-4 shrink-0 text-brand-600" aria-hidden />
                    {formatEventDate(order.event.starts_at, locale, false)}
                  </p>
                  <p className="mt-0.5 flex items-center gap-1.5 text-ink-600">
                    <Clock className="size-4 shrink-0 text-brand-600" aria-hidden />
                    {formatEventTime(order.event.starts_at, locale)}
                  </p>
                  <p className="mt-0.5 flex items-start gap-1.5 text-ink-600">
                    <MapPin className="mt-0.5 size-4 shrink-0 text-brand-600" aria-hidden />
                    <span className="line-clamp-2">{order.event.venue_name}, {order.event.city}</span>
                  </p>
                </div>
              </div>

              <p className="mt-5 flex items-center justify-between gap-3 border-t border-ink-100 pt-4 text-sm">
                <span className="font-bold text-ink-900">{t("tickets", { count: order.tickets.length })}</span>
                <span className="text-right text-ink-600">{order.items.map((i) => `${i.name} × ${i.quantity}`).join(", ")}</span>
              </p>

              <ul className="mt-3 space-y-3">
                {order.tickets.map((tk) => (
                  <li key={tk.code} className="flex items-center gap-4 rounded-xl border border-brand-100 bg-brand-50/60 p-3 print:break-inside-avoid print:border-ink-300">
                    <div className="shrink-0 rounded-lg bg-white p-2 shadow-sm">
                      <QRCodeSVG value={tk.qr} size={104} level="M" role="img" aria-label={t("qrAlt", { code: tk.code })} />
                    </div>
                    <div className="min-w-0 border-l-2 border-dashed border-brand-200 pl-4 text-sm">
                      <p className="font-bold text-brand-700">{tk.category}</p>
                      <p className="mt-0.5 font-mono text-[13px] font-semibold tracking-wide text-ink-900">{tk.code}</p>
                      {tk.seat_no && <p className="mt-0.5 text-xs text-ink-600">{t("seat", { seat: tk.seat_no })}</p>}
                      {tk.holder_name && <p className="mt-0.5 truncate text-xs text-ink-600">{t("holder", { name: tk.holder_name })}</p>}
                      <span className="mt-1.5 inline-flex items-center gap-1 rounded-md bg-emerald-100 px-2 py-0.5 text-xs font-semibold text-emerald-700">
                        <Check className="size-3" aria-hidden />
                        {t("valid")}
                      </span>
                    </div>
                  </li>
                ))}
              </ul>

              <div className="mt-5 space-y-3 print:hidden">
                <a
                  href={`${API_URL}/orders/${order.reference}/tickets.pdf?key=${order.key}`}
                  className={buttonClasses("primary", "lg", "w-full")}
                  download
                >
                  <Download className="size-5" aria-hidden />
                  {t("download")}
                </a>
                <div className="flex flex-wrap gap-3">
                  <button type="button" onClick={resendEmail} disabled={resend.busy || !!resend.ok} className={buttonClasses("outline", "md", "flex-auto whitespace-nowrap px-4")}>
                    {resend.busy ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <Mail className="size-4" aria-hidden />}
                    {t("resend")}
                  </button>
                  <button type="button" onClick={() => window.print()} className={buttonClasses("outline", "md", "flex-auto whitespace-nowrap px-4")}>
                    <Printer className="size-4" aria-hidden />
                    {t("print")}
                  </button>
                </div>
                {(resend.ok || resend.error) && (
                  <p role="status" className={cn("text-center text-sm", resend.ok ? "text-emerald-700" : "text-red-600")}>{resend.ok ?? resend.error}</p>
                )}
                {user ? (
                  <Link href="/account/bookings" className={buttonClasses("ghost", "md", "w-full text-brand-700")}>{t("bookings")}</Link>
                ) : (
                  <Link href="/events" className={buttonClasses("ghost", "md", "w-full text-brand-700")}>{t("browse")}</Link>
                )}
              </div>
            </aside>
          </div>
        )}
      </div>
    </div>
  );
}

function Stat({ icon: Icon, label, value, strong }: { icon: typeof Wallet; label: string; value: string; strong?: boolean }) {
  return (
    <div className="flex items-center gap-3 sm:justify-center sm:px-2">
      <Icon className="size-7 shrink-0 text-brand-600" strokeWidth={1.6} aria-hidden />
      <div className="min-w-0">
        <dt className="text-xs text-ink-500">{label}</dt>
        <dd className={cn("font-bold text-ink-900", strong && "text-lg text-brand-700")}>{value}</dd>
      </div>
    </div>
  );
}

function NextTile({ icon: Icon, title, text }: { icon: typeof Wallet; title: string; text: string }) {
  return (
    <li className="flex items-start gap-3 rounded-xl border border-ink-100 bg-ink-50/50 p-4">
      <Icon className="size-6 shrink-0 text-brand-600" aria-hidden />
      <span>
        <span className="block text-sm font-bold text-ink-900">{title}</span>
        <span className="mt-0.5 block text-xs text-ink-600">{text}</span>
      </span>
    </li>
  );
}
