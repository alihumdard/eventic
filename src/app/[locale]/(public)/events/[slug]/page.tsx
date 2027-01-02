// Screen 03: event details. Sections the organizer left empty (lineup, video, FAQ...) are not shown.
import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import {
  ArrowRight,
  Armchair,
  Building2,
  CalendarDays,
  CalendarPlus,
  ChevronRight,
  Clock,
  Crown,
  ExternalLink,
  Handshake,
  Lightbulb,
  Info,
  UsersRound,
  MapPinned,
  CircleHelp,
  MapPin,
  Mic,
  Music,
  ParkingCircle,
  Play,
  Share2,
  ShieldCheck,
  Speaker,
  Users,
  UtensilsCrossed,
  Baby,
  type LucideIcon,
  CalendarX2,
} from "lucide-react";
import { Link } from "@/i18n/navigation";
import { buttonClasses } from "@/components/ui/Button";
import { PaymentLogos } from "@/components/PaymentLogos";
import { BookingCard } from "@/components/event/BookingCard";
import { ShareButtons } from "@/components/event/ShareButtons";
import { FaqList } from "@/components/event/FaqList";
import { getEvent } from "@/lib/events";
import { categoryStyle } from "@/lib/event-media";
import { formatEventDate, formatEventTime } from "@/lib/format";
import concertHero from "../../../../../../public/images/event-hero-concert.jpg";
import ctaImage from "../../../../../../public/images/events-cta.jpg";

type Props = { params: Promise<{ locale: string; slug: string }> };

const HIGHLIGHT_ICONS: Record<string, LucideIcon> = {
  live_music: Music,
  artists: Mic,
  stage_sound: Speaker,
  food: UtensilsCrossed,
  vip: Crown,
  speakers: Users,
  networking: Handshake,
  workshops: Lightbulb,
  family: Baby,
  parking: ParkingCircle,
  security: ShieldCheck,
  seating: Armchair,
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, slug } = await params;
  const event = await getEvent(locale, slug);
  const t = await getTranslations({ locale, namespace: "event" });
  return {
    title: event?.title ?? t("metaFallback"),
    description: event?.description ?? undefined,
  };
}

export default async function EventPage({ params }: Props) {
  const { locale, slug } = await params;
  setRequestLocale(locale);
  const event = await getEvent(locale, slug);
  if (!event) notFound();

  const t = await getTranslations("event");
  const tc = await getTranslations("categories");
  const style = categoryStyle(event.category);
  const CategoryIcon = style.icon;
  const category = tc.has(event.category) ? tc(event.category) : event.category;
  const hero = event.poster_url ?? (event.category === "concert" || event.category === "festival" ? concertHero : style.image);
  const details = event.details ?? { highlights: [], video_url: null, gallery: [], speakers: [], faqs: [] };
  const gallery = details.gallery;
  const place = [event.venue_name, event.venue_address, event.city].filter(Boolean).join(", ");
  const mapQuery = encodeURIComponent(place);
  const categories = event.ticket_categories ?? [];
  const cancelled = event.status === "cancelled";
  const onSale = !cancelled && event.is_on_sale && categories.some((c) => !c.sold_out);

  const tabs = [
    { id: "overview", label: t("tabOverview"), icon: Info },
    ...(details.speakers.length ? [{ id: "lineup", label: t("tabLineup"), icon: UsersRound }] : []),
    { id: "venue", label: t("tabVenue"), icon: MapPinned },
    ...(details.faqs.length ? [{ id: "faq", label: t("tabFaq"), icon: CircleHelp }] : []),
  ];

  const heading = "font-display text-2xl font-extrabold text-ink-900 sm:text-[28px]";

  return (
    <>
      {/* ---- Hero ----------------------------------------------------------- */}
      <section className="relative isolate overflow-hidden bg-brand-950">
        {hero ? (
          // Desktop: the picture fills the right part, so its subject is not hidden behind the text.
          <div className="absolute inset-y-0 right-0 -z-10 w-full lg:w-[66%]">
            <Image
              src={hero}
              alt=""
              fill
              priority
              sizes="(min-width: 1024px) 66vw, 100vw"
              className="object-cover object-center"
              {...(typeof hero === "string" ? {} : { placeholder: "blur" as const })}
            />
          </div>
        ) : (
          <div className={`absolute inset-0 -z-10 bg-gradient-to-br ${style.bg}`} aria-hidden />
        )}
        <div
          className="absolute inset-0 -z-10 bg-gradient-to-b from-brand-950/85 via-brand-950/75 to-brand-950/90 lg:bg-gradient-to-r lg:from-brand-950 lg:from-35% lg:via-brand-950/70 lg:via-55% lg:to-brand-950/10"
          aria-hidden
        />
        <div className="container-page flex flex-col justify-center pb-28 pt-8 sm:pb-32 sm:pt-10 lg:min-h-[520px] lg:pb-32">
          <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 text-sm text-brand-200">
            <Link href="/" className="hover:text-white">{t("breadcrumbHome")}</Link>
            <ChevronRight className="size-4 text-brand-400" aria-hidden />
            <Link href="/events" className="hover:text-white">{t("breadcrumbEvents")}</Link>
            <ChevronRight className="size-4 text-brand-400" aria-hidden />
            <span className="line-clamp-1 text-white" aria-current="page">{event.title}</span>
          </nav>

          <span className="mt-6 inline-flex self-start items-center gap-1.5 rounded-lg bg-white px-2.5 py-1 text-xs font-bold text-brand-700">
            <CategoryIcon className="size-3.5" aria-hidden />
            {category}
          </span>
          <h1 className="mt-3 max-w-2xl font-display text-[32px] font-extrabold leading-[1.15] tracking-tight text-white sm:text-5xl lg:text-[52px]">
            {event.title}
          </h1>
          {event.description && (
            <p className="mt-4 line-clamp-3 max-w-xl text-base leading-relaxed text-brand-100 sm:text-lg">{event.description}</p>
          )}

          <ul className="mt-7 flex max-w-2xl flex-wrap items-start gap-x-6 gap-y-3 text-[15px] font-semibold text-white">
            <li className="flex items-center gap-2">
              <CalendarDays className="size-5 text-brand-200" aria-hidden />
              {formatEventDate(event.starts_at, locale, false)}
            </li>
            <li className="flex items-center gap-2">
              <Clock className="size-5 text-brand-200" aria-hidden />
              {formatEventTime(event.starts_at, locale)}
            </li>
            <li className="flex items-start gap-2">
              <MapPin className="mt-px size-5 shrink-0 text-brand-200" aria-hidden />
              {event.venue_name}, {event.city}
            </li>
          </ul>
        </div>
      </section>

      {/* ---- Body: content + booking aside -------------------------------- */}
      <div className="container-page relative z-10 -mt-16 sm:-mt-20">
        {cancelled && (
          <div role="alert" className="mb-4 flex items-start gap-3 rounded-2xl bg-rose-600 px-4 py-3.5 text-white shadow-lg sm:px-5">
            <CalendarX2 className="mt-0.5 size-5 shrink-0" aria-hidden />
            <p className="text-sm leading-relaxed">
              <strong className="block font-display text-base">{t("cancelledTitle")}</strong>
              {t("cancelledText")}
            </p>
          </div>
        )}
        <div className="grid grid-cols-1 gap-8 rounded-3xl bg-white p-4 shadow-[0_20px_60px_rgb(46_16_101/0.10)] ring-1 ring-ink-100 sm:p-6 lg:grid-cols-[minmax(0,1fr)_380px] lg:gap-10 lg:p-8">
          <aside className="flex min-w-0 flex-col gap-6 lg:order-2 lg:row-span-2">
            <div className="flex flex-col gap-6 lg:sticky lg:top-24">
              <BookingCard slug={event.slug} categories={categories} maxPerOrder={event.max_tickets_per_order} onSale={onSale} cancelled={cancelled} />

              {/* Practical info */}
              <div className="rounded-3xl bg-white p-5 ring-1 ring-ink-100 sm:p-6">
                <dl className="divide-y divide-ink-100">
                  <InfoRow icon={CalendarDays} label={t("date")}>
                    {formatEventDate(event.starts_at, locale, false)}
                  </InfoRow>
                  <InfoRow icon={Clock} label={t("time")}>
                    {formatEventTime(event.starts_at, locale)}
                    {event.ends_at && ` – ${formatEventTime(event.ends_at, locale)}`}
                  </InfoRow>
                  <InfoRow icon={MapPin} label={t("venue")}>
                    {event.venue_name}, {event.city}
                    <a
                      href={`https://www.google.com/maps/search/?api=1&query=${mapQuery}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-1 flex w-fit items-center gap-1 text-sm font-semibold text-brand-700 hover:underline"
                    >
                      {t("viewMap")}
                      <ExternalLink className="size-3.5" aria-hidden />
                    </a>
                  </InfoRow>
                  {event.organizer && (
                    <InfoRow icon={Building2} label={t("organizer")}>
                      {event.organizer.name}
                    </InfoRow>
                  )}
                  <div className="flex gap-4 pt-4">
                    <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-600">
                      <Share2 className="size-5" aria-hidden />
                    </span>
                    <div className="min-w-0">
                      <dt className="font-semibold text-ink-900">{t("share")}</dt>
                      <dd className="mt-2.5">
                        <ShareButtons title={event.title} />
                      </dd>
                    </div>
                  </div>
                </dl>
              </div>

              <div className="rounded-3xl bg-ink-50/70 p-5 ring-1 ring-ink-100">
                <p className="mb-3 flex items-center gap-2 text-sm font-semibold text-ink-700">
                  <ShieldCheck className="size-4 text-emerald-600" aria-hidden />
                  {t("payWith")}
                </p>
                <PaymentLogos size="sm" className="[&>li]:ring-1 [&>li]:ring-ink-100" />
              </div>
            </div>
          </aside>

          <div className="min-w-0 lg:order-1">
            {/* Section tabs (jump links) */}
            <nav aria-label={t("tabOverview")} className="-mx-1 overflow-x-auto px-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              <ul className="flex w-max min-w-full gap-1 rounded-2xl bg-ink-50 p-1.5 ring-1 ring-ink-100">
                {tabs.map(({ id, label, icon: TabIcon }, i) => (
                  <li key={id}>
                    <a
                      href={`#${id}`}
                      className={
                        i === 0
                          ? "flex items-center gap-2 whitespace-nowrap rounded-xl bg-gradient-to-r from-brand-600 to-fuchsia-600 px-4 py-2.5 text-sm font-semibold text-white shadow-[0_6px_16px_rgb(124_58_237/0.3)]"
                          : "flex items-center gap-2 whitespace-nowrap rounded-xl px-4 py-2.5 text-sm font-semibold text-ink-800 transition hover:bg-white hover:text-brand-700"
                      }
                    >
                      <TabIcon className={i === 0 ? "size-4" : "size-4 text-brand-600"} aria-hidden />
                      {label}
                    </a>
                  </li>
                ))}
              </ul>
            </nav>

            {/* About */}
            <section id="overview" className="scroll-mt-28 pt-8">
              <h2 className={heading}>{t("about")}</h2>
              {event.description && (
                <p className="mt-3 whitespace-pre-line text-[15px] leading-relaxed text-ink-600 sm:text-base">{event.description}</p>
              )}
              {gallery[0] && (
                <div className="relative mt-6 aspect-[16/9] overflow-hidden rounded-2xl bg-brand-950 sm:aspect-[21/9]">
                  <Image src={gallery[0]} alt={event.title} fill sizes="(min-width: 1024px) 760px, 95vw" className="object-cover" />
                  {details.video_url && (
                    <a
                      href={details.video_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={t("watchVideo")}
                      className="absolute inset-0 grid place-items-center bg-brand-950/25 transition hover:bg-brand-950/40"
                    >
                      <span className="grid size-16 place-items-center rounded-full border-2 border-white/80 bg-white/20 text-white backdrop-blur-sm sm:size-20">
                        <Play className="ml-1 size-7 fill-current sm:size-8" aria-hidden />
                      </span>
                    </a>
                  )}
                </div>
              )}
            </section>

            {/* Highlights */}
            {details.highlights.length > 0 && (
              <section className="pt-10">
                <h2 className={heading}>{t("highlightsTitle")}</h2>
                <ul className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-5">
                  {details.highlights.map((h) => {
                    const Icon = HIGHLIGHT_ICONS[h] ?? CalendarPlus;
                    return (
                      <li
                        key={h}
                        className="flex flex-col items-center gap-3 rounded-2xl border border-ink-200 bg-white px-3 py-5 text-center transition duration-300 ease-out hover:-translate-y-1.5 hover:border-brand-300 hover:shadow-[0_14px_30px_rgb(91_33_182/0.14)] motion-reduce:transition-none motion-reduce:hover:translate-y-0"
                      >
                        <span className="grid size-14 place-items-center rounded-full bg-brand-100 text-brand-600">
                          <Icon className="size-7" strokeWidth={1.7} aria-hidden />
                        </span>
                        <span className="text-sm font-semibold leading-snug text-ink-800">
                          {t.has(`highlights.${h}`) ? t(`highlights.${h}`) : h}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              </section>
            )}

            {/* Lineup */}
            {details.speakers.length > 0 && (
              <section id="lineup" className="scroll-mt-28 pt-10">
                <h2 className={heading}>{t("lineupTitle")}</h2>
                <ul className="mt-5 grid grid-cols-1 gap-4 min-[480px]:grid-cols-2 md:grid-cols-3">
                  {details.speakers.map((p) => (
                    <li key={p.name} className="overflow-hidden rounded-2xl bg-white ring-1 ring-ink-100 transition hover:shadow-card">
                      <div className="relative aspect-[4/3] bg-gradient-to-br from-brand-600 to-brand-900">
                        {p.photo_url ? (
                          <Image src={p.photo_url} alt={p.name} fill sizes="(min-width: 768px) 260px, (min-width: 480px) 45vw, 90vw" className="object-cover object-[60%_25%]" />
                        ) : (
                          <span className="absolute inset-0 grid place-items-center font-display text-4xl font-extrabold text-white/90">
                            {p.name.slice(0, 1)}
                          </span>
                        )}
                      </div>
                      <div className="px-4 py-3">
                        <p className="font-display font-bold text-ink-900">{p.name}</p>
                        {p.role && <p className="text-sm text-ink-500">{p.role}</p>}
                      </div>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {/* Venue */}
            <section id="venue" className="scroll-mt-28 pt-10">
              <h2 className={heading}>{t("venueTitle")}</h2>
              <div className="mt-5 overflow-hidden rounded-2xl ring-1 ring-ink-100">
                <iframe
                  title={place}
                  src={`https://maps.google.com/maps?q=${mapQuery}&z=15&output=embed`}
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                  className="h-64 w-full border-0 sm:h-80"
                />
                <div className="flex flex-wrap items-center justify-between gap-3 bg-white px-4 py-4">
                  <p className="flex items-start gap-2 text-sm font-medium text-ink-700">
                    <MapPin className="mt-0.5 size-4 shrink-0 text-brand-600" aria-hidden />
                    {place}
                  </p>
                  <a
                    href={`https://www.google.com/maps/search/?api=1&query=${mapQuery}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-1 text-sm font-semibold text-brand-700 hover:underline"
                  >
                    {t("viewMap")}
                    <ExternalLink className="size-3.5" aria-hidden />
                  </a>
                </div>
              </div>
            </section>

            {/* FAQ */}
            {details.faqs.length > 0 && (
              <section id="faq" className="scroll-mt-28 pt-10">
                <h2 className={heading}>{t("faqTitle")}</h2>
                <div className="mt-5">
                  <FaqList items={details.faqs} />
                </div>
              </section>
            )}
          </div>
        </div>

        {/* ---- Bottom CTA --------------------------------------------------- */}
        {onSale && (
          <section className="relative isolate my-14 overflow-hidden rounded-3xl bg-brand-900 text-white shadow-[0_20px_50px_rgb(46_16_101/0.3)]">
            <Image src={ctaImage} alt="" placeholder="blur" fill sizes="(min-width: 1440px) 1340px, 95vw" className="-z-10 object-cover object-[right_center]" />
            <div className="absolute inset-0 -z-10 bg-gradient-to-r from-brand-950/40 via-brand-900/10 to-transparent max-md:bg-brand-950/40" aria-hidden />
            <div className="flex flex-col gap-6 px-6 py-8 sm:px-10 md:flex-row md:items-center md:justify-between">
              <div className="flex items-start gap-5">
                <span className="grid size-14 shrink-0 place-items-center rounded-2xl bg-white/10 ring-1 ring-white/20">
                  <CalendarPlus className="size-7" strokeWidth={1.6} aria-hidden />
                </span>
                <div>
                  <h2 className="font-display text-2xl font-extrabold sm:text-[28px]">{t("ctaTitle")}</h2>
                  <p className="mt-1 max-w-xl text-sm text-brand-100">{t("ctaText", { title: event.title })}</p>
                </div>
              </div>
              <a href="#tickets" className={buttonClasses("white", "lg", "shrink-0 text-brand-700")}>
                {t("ctaButton")}
                <ArrowRight className="size-4" aria-hidden />
              </a>
            </div>
          </section>
        )}
        {!onSale && <div className="h-14" />}
      </div>
    </>
  );
}

function InfoRow({ icon: Icon, label, children }: { icon: LucideIcon; label: string; children: React.ReactNode }) {
  return (
    <div className="flex gap-4 py-4 first:pt-0">
      <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-600">
        <Icon className="size-5" aria-hidden />
      </span>
      <div className="min-w-0">
        <dt className="font-semibold text-ink-900">{label}</dt>
        <dd className="text-[15px] text-ink-600">{children}</dd>
      </div>
    </div>
  );
}
