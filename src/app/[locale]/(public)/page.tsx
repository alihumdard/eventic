import Image from "next/image";
import { getTranslations, setRequestLocale } from "next-intl/server";
import {
  ArrowRight,
  BarChart3,
  CalendarDays,
  CalendarPlus,
  CheckCircle2,
  Globe,
  Layers,
  Mail,
  Printer,
  QrCode,
  ShieldCheck,
  Ticket,
  TrendingUp,
  UserRound,
  UserRoundCheck,
  Users,
  Zap,
} from "lucide-react";
import { api } from "@/lib/api";
import type { HomeData } from "@/lib/types";
import { demoHome, usesDemoData } from "@/lib/demo";
import { ButtonLink } from "@/components/ui/Button";
import { EventCard } from "@/components/events/EventCard";
import { HeroSearch } from "@/components/home/HeroSearch";
import { NewsletterForm } from "@/components/home/NewsletterForm";
import { TestimonialsCarousel } from "@/components/home/TestimonialsCarousel";
import { PaymentLogos } from "@/components/PaymentLogos";
import heroImage from "../../../../public/images/hero.png";
import heroPhone from "../../../../public/images/hero-phone.png";
import slideSinger from "../../../../public/images/hero-slides/singer.jpg";
import slideScan from "../../../../public/images/hero-slides/scan.jpg";
import slideCrowd from "../../../../public/images/hero-slides/crowd.jpg";
import adAirtel from "../../../../public/images/ads/airtel-forfait.png";
import logoSlogan from "../../../../public/images/brand/logo-slogan.png";
import { HeroSlider } from "@/components/home/HeroSlider";
import { AdSlide, LogoSlide, PhotoBackground, SlideFrame, SlideText, ZOOM } from "@/components/home/HeroSlides";
import whyImage from "../../../../public/images/why-happy-buyer.jpg";
import toolsImage from "../../../../public/images/tools-dashboard.png";
import organizerCrowd from "../../../../public/images/organizer-crowd.jpg";

const EMPTY: HomeData = { featured: [], upcoming: [], categories: {}, cities: [], stats: { events: 0, tickets_sold: 0, organizers: 0 }, testimonials: [], partners: [] };

async function getHome(locale: string): Promise<HomeData> {
  try {
    return await api<HomeData>("/home", { locale, revalidate: 60 });
  } catch {
    // No backend configured yet (design preview): show the sample snapshot. Otherwise the page still renders, empty.
    return usesDemoData ? demoHome(locale) : EMPTY;
  }
}

function SectionTitle({ title, text, light = false }: { title: string; text?: string; light?: boolean }) {
  return (
    <div>
      <h2 className={`flex items-center gap-3 font-display text-2xl font-extrabold sm:gap-4 sm:text-3xl ${light ? "text-white" : "text-ink-900"}`}>
        <span className="h-1 w-6 shrink-0 rounded-full bg-brand-600 sm:w-10" aria-hidden />
        {title}
      </h2>
      {text && <p className={`mt-2 pl-9 text-sm sm:pl-14 ${light ? "text-brand-100" : "text-ink-500"}`}>{text}</p>}
    </div>
  );
}

export default async function HomePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("home");
  const home = await getHome(locale);

  const events = home.upcoming.slice(0, 4);

  const features = [
    { icon: Zap, key: "booking" },
    { icon: ShieldCheck, key: "payments" },
    { icon: QrCode, key: "qr" },
    { icon: Layers, key: "boxOffice" },
    { icon: Globe, key: "bilingual" },
  ] as const;

  const tools = [
    { icon: CalendarDays, key: "events" },
    { icon: Printer, key: "pos" },
    { icon: BarChart3, key: "reports" },
    { icon: UserRoundCheck, key: "access" },
  ] as const;

  const steps = [
    { icon: CalendarPlus, key: "create" },
    { icon: Ticket, key: "sell" },
    { icon: TrendingUp, key: "track" },
    { icon: QrCode, key: "checkin" },
  ] as const;

  const number = new Intl.NumberFormat(locale === "en" ? "en-GB" : "fr-FR");
  const stats = [
    { icon: CalendarDays, value: number.format(home.stats?.events ?? 0), label: t("stats.events") },
    { icon: Users, value: number.format(home.stats?.tickets_sold ?? 0), label: t("stats.tickets") },
    { icon: UserRound, value: number.format(home.stats?.organizers ?? 0), label: t("stats.organizers") },
    { icon: ShieldCheck, value: t("stats.signedValue"), label: t("stats.signed") },
  ];

  return (
    <>
      {/* ---- Hero slider (client request): presentation slides, then an advertisement, then logo + slogan -- */}
      {/* Desktop: the hero fits the first screen; the search card overlaps its bottom edge. */}
      <HeroSlider
        className="lg:h-[calc(100svh-108px-40px)] lg:max-h-[620px] lg:min-h-[470px]"
        labels={{
          region: t("slider.label"),
          prev: t("previous"),
          next: t("next"),
          goTo: t.raw("slider.goTo") as string,
          pause: t("slider.pause"),
          play: t("slider.play"),
        }}
        slides={[
          <SlideFrame
            key="platform"
            background={
              <>
                <div className="absolute inset-x-0 top-0 bottom-0 -z-10 overflow-hidden lg:bottom-12">
                  {/* Phones and tablets: the ticket phone sits behind the text (the wide picture cannot fit a narrow screen). */}
                  <Image
                    src={heroPhone}
                    alt=""
                    priority
                    placeholder="blur"
                    fill
                    sizes="100vw"
                    className="object-cover object-[center_70%] opacity-60 blur-[2px] lg:hidden"
                  />
                  <Image src={heroImage} alt="" priority placeholder="blur" fill sizes="100vw" className={`${ZOOM} hidden object-cover object-right lg:block`} />
                </div>
                <div
                  className="absolute inset-0 -z-10 bg-gradient-to-b from-brand-950/90 via-brand-950/85 to-brand-950/70 lg:bg-gradient-to-r lg:from-brand-950 lg:via-brand-950/60 lg:to-brand-950/10"
                  aria-hidden
                />
              </>
            }
          >
            <SlideText
              as="h1"
              badge={t("badge")}
              badgeIcon={<CalendarDays className="size-3.5" aria-hidden />}
              title={t("heroTitle")}
              highlight={t("heroHighlight")}
              text={t("heroText")}
              actions={
                <>
                  <ButtonLink href="/events" size="lg" className="bg-gradient-to-r from-brand-500 to-fuchsia-600 hover:from-brand-600 hover:to-fuchsia-700">
                    {t("explore")}
                    <ArrowRight className="size-4" aria-hidden />
                  </ButtonLink>
                  <ButtonLink href="/auth/register?type=organizer" variant="outlineLight" size="lg">
                    <CalendarDays className="size-4" aria-hidden />
                    {t("createYourEvent")}
                  </ButtonLink>
                </>
              }
            />
          </SlideFrame>,
          <SlideFrame key="attendees" background={<PhotoBackground src={slideSinger} position="70% 30%" />}>
            <SlideText
              badge={t("slider.attendees.badge")}
              badgeIcon={<Ticket className="size-3.5" aria-hidden />}
              title={t("slider.attendees.title")}
              highlight={t("slider.attendees.highlight")}
              text={t("slider.attendees.text")}
              actions={
                <ButtonLink href="/events" size="lg" className="bg-gradient-to-r from-brand-500 to-fuchsia-600 hover:from-brand-600 hover:to-fuchsia-700">
                  {t("explore")}
                  <ArrowRight className="size-4" aria-hidden />
                </ButtonLink>
              }
            />
          </SlideFrame>,
          <SlideFrame key="entry" background={<PhotoBackground src={slideScan} side="right" position="40% 40%" />}>
            <SlideText
              badge={t("slider.entry.badge")}
              badgeIcon={<QrCode className="size-3.5" aria-hidden />}
              title={t("slider.entry.title")}
              highlight={t("slider.entry.highlight")}
              text={t("slider.entry.text")}
              actions={
                <ButtonLink href="/auth/register?type=organizer" size="lg" className="bg-gradient-to-r from-brand-500 to-fuchsia-600 hover:from-brand-600 hover:to-fuchsia-700">
                  <CalendarDays className="size-4" aria-hidden />
                  {t("createYourEvent")}
                </ButtonLink>
              }
            />
          </SlideFrame>,
          <AdSlide key="ad" label={t("slider.ad")} background={slideCrowd} ad={{ src: adAirtel, alt: t("slider.adAlt") }} />,
          <LogoSlide key="logo" src={logoSlogan} alt={t("slider.logoAlt")} slogan={t("slider.slogan")} />,
        ]}
      />

      {/* ---- Search ---------------------------------------------------- */}
      <div className="container-page relative z-10 -mt-12">
        <div className="mx-auto max-w-5xl">
          <HeroSearch cities={home.cities} />
        </div>
      </div>

      {/* ---- Features strip --------------------------------------------- */}
      <section className="container-page py-10">
        <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-5 lg:divide-x lg:divide-ink-200">
          {features.map(({ icon: Icon, key }) => (
            <li key={key} className="flex items-start gap-3 lg:px-4 lg:first:pl-0">
              <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-brand-100 text-brand-600">
                <Icon className="size-6" aria-hidden />
              </span>
              <div>
                <h3 className="font-display text-sm font-bold text-ink-900">{t(`features.${key}.title`)}</h3>
                <p className="mt-1 text-xs leading-relaxed text-ink-500">{t(`features.${key}.text`)}</p>
              </div>
            </li>
          ))}
        </ul>
      </section>

      {/* ---- Upcoming events ---------------------------------------------- */}
      <section className="container-page pb-16">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <SectionTitle title={t("upcoming")} />
          <ButtonLink href="/events" variant="ghost" size="sm" className="text-brand-700 hover:bg-brand-50">
            {t("viewAll")}
            <ArrowRight className="size-4" aria-hidden />
          </ButtonLink>
        </div>
        {events.length > 0 ? (
          <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4 [&>*]:min-w-0">
            {events.map((e) => (
              <EventCard key={e.id} event={e} />
            ))}
          </div>
        ) : (
          <p className="mt-8 rounded-card border border-dashed border-ink-200 bg-white p-10 text-center text-ink-500">{t("noEvents")}</p>
        )}
      </section>

      {/* ---- How it works (screen 09, merged into the home page) ----------- */}
      <section id="how-it-works" className="scroll-mt-24 border-t border-ink-200 bg-white py-14 lg:py-16">
        <div className="container-page">
          <SectionTitle title={t("how.title")} text={t("how.text")} />
          <ol className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4 lg:gap-8">
            {steps.map(({ icon: Icon, key }, i) => (
              <li
                key={key}
                className="group relative flex flex-col rounded-3xl bg-white p-6 shadow-[0_10px_30px_rgb(46_16_101/0.07)] ring-1 ring-ink-100 transition duration-300 ease-out hover:-translate-y-1.5 hover:shadow-[0_18px_40px_rgb(91_33_182/0.14)] hover:ring-brand-200 motion-reduce:transition-none motion-reduce:hover:translate-y-0"
              >
                <div className="flex items-center gap-3">
                  <span
                    className="grid size-9 shrink-0 place-items-center rounded-full bg-gradient-to-br from-brand-600 to-fuchsia-600 font-display text-base font-extrabold text-white shadow-[0_6px_14px_rgb(124_58_237/0.35)]"
                    aria-label={t("how.step", { n: i + 1 })}
                  >
                    {i + 1}
                  </span>
                  <h3 className="font-display text-lg font-extrabold leading-tight text-ink-900">{t(`how.steps.${key}.title`)}</h3>
                </div>
                <span className="mx-auto my-6 grid size-24 place-items-center rounded-[28px] bg-gradient-to-br from-brand-100 via-brand-50 to-fuchsia-50 text-brand-600 transition-colors duration-300 group-hover:from-brand-600 group-hover:via-brand-600 group-hover:to-fuchsia-600 group-hover:text-white">
                  <Icon className="size-11" strokeWidth={1.6} aria-hidden />
                </span>
                <p className="text-sm leading-relaxed text-ink-600">{t(`how.steps.${key}.text`)}</p>
                {i < steps.length - 1 && (
                  <ArrowRight
                    className="absolute -right-7 top-1/2 hidden size-5 -translate-y-1/2 text-brand-400 lg:block"
                    aria-hidden
                  />
                )}
              </li>
            ))}
          </ol>
          <div className="mt-8 flex justify-center">
            <ButtonLink href="/how-it-works" variant="outline" size="lg" className="group border-brand-600 bg-white text-brand-700 hover:bg-brand-600 hover:text-white hover:shadow-[0_10px_24px_rgb(91_33_182/0.25)]">
              {t("how.more")}
              <ArrowRight className="size-4 transition-transform duration-200 group-hover:translate-x-1" aria-hidden />
            </ButtonLink>
          </div>
        </div>
      </section>

      {/* ---- Why choose + organizers CTA (picture sits on the section's bottom edge) -- */}
      <section className="bg-white pt-8 lg:pt-6">
        <div className="container-page grid items-center gap-8 md:grid-cols-2 md:items-end lg:grid-cols-[1.05fr_0.85fr_1.2fr] lg:gap-6">
          <div className="md:pb-6 lg:pb-2">
            <h2 className="flex items-center gap-3 font-display text-2xl font-extrabold text-ink-900 sm:gap-4 sm:text-[28px] xl:whitespace-nowrap">
              <span className="h-1 w-6 shrink-0 rounded-full bg-brand-600 sm:w-10" aria-hidden />
              {t("whyTitle")}
            </h2>
            <div className="pl-9 sm:pl-14">
              <p className="mt-1 max-w-sm text-sm leading-snug text-ink-700">{t("whyText")}</p>
              <ul className="mt-4 space-y-1.5">
                {(t.raw("why") as string[]).map((line) => (
                  <li key={line} className="flex items-center gap-3 text-sm text-ink-800">
                    <CheckCircle2 className="size-5 shrink-0 fill-brand-600 text-white" aria-hidden />
                    {line}
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <Image
            src={whyImage}
            alt=""
            placeholder="blur"
            sizes="(min-width: 1024px) 26vw, 80vw"
            className="mx-auto w-full max-w-xs self-end sm:max-w-sm lg:max-w-none"
          />

          <div className="relative isolate mb-8 overflow-hidden rounded-3xl bg-brand-900 px-6 py-7 sm:px-7 sm:py-8 md:col-span-2 lg:col-span-1 text-white shadow-[0_16px_40px_rgb(46_16_101/0.3)] lg:mb-2">
            <Image
              src={organizerCrowd}
              alt=""
              placeholder="blur"
              fill
              sizes="(min-width: 1024px) 38vw, 95vw"
              className="-z-10 object-cover object-right"
            />
            <div className="absolute inset-0 -z-10 bg-gradient-to-r from-brand-800/95 via-brand-700/75 to-brand-600/20" aria-hidden />
            <div className="flex items-center gap-4">
              <CalendarDays className="size-9 shrink-0" strokeWidth={1.6} aria-hidden />
              <h3 className="font-display text-2xl font-extrabold">{t("orgTitle")}</h3>
            </div>
            <div className="sm:pl-[52px]">
              <p className="mt-2 max-w-xs text-sm leading-snug text-brand-50">{t("orgText")}</p>
              <ButtonLink href="/auth/register?type=organizer" variant="white" className="mt-5 h-11 px-6 text-brand-700">
                {t("orgCta")}
                <ArrowRight className="size-4" aria-hidden />
              </ButtonLink>
            </div>
          </div>
        </div>
      </section>

      {/* ---- Powerful tools ---------------------------------------------- */}
      <section className="py-16">
        <div className="container-page">
          <SectionTitle title={t("toolsTitle")} text={t("toolsText")} />
          <div className="mt-10 grid items-center gap-12 lg:grid-cols-2">
            <Image
              src={toolsImage}
              alt=""
              sizes="(min-width: 1024px) 50vw, 95vw"
              className="mx-auto w-full max-w-xl drop-shadow-xl"
            />
            <div className="grid gap-4 sm:grid-cols-2">
              {tools.map(({ icon: Icon, key }) => (
                <div key={key} className="flex gap-4 rounded-card border border-ink-100 bg-white p-5 shadow-card">
                  <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-600">
                    <Icon className="size-6" aria-hidden />
                  </span>
                  <div>
                    <h3 className="font-display text-sm font-bold text-ink-900">{t(`tools.${key}.title`)}</h3>
                    <p className="mt-1 text-xs leading-relaxed text-ink-500">{t(`tools.${key}.text`)}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ---- Stats band: real figures from the API (section 13: no invented numbers) -- */}
      <section className="relative isolate overflow-hidden bg-brand-950">
        <Image src={organizerCrowd} alt="" fill sizes="100vw" className="-z-10 object-cover opacity-25 mix-blend-luminosity" />
        <div className="absolute inset-0 -z-10 bg-gradient-to-r from-brand-950/90 via-brand-900/80 to-brand-950/90" aria-hidden />
        <ul className="container-page grid grid-cols-2 gap-y-6 py-5 lg:grid-cols-4 lg:divide-x lg:divide-white/15">
          {stats.map(({ icon: Icon, value, label }) => (
            <li key={label} className="flex items-center justify-center gap-4 px-4 text-white">
              <Icon className="size-8 shrink-0" strokeWidth={1.5} aria-hidden />
              <div className="leading-tight">
                <p className="font-display text-xl font-extrabold">{value}</p>
                <p className="text-xs text-brand-100">{label}</p>
              </div>
            </li>
          ))}
        </ul>
      </section>

      {/* ---- Testimonials: only approved ones from the admin panel (section 13) ---- */}
      {home.testimonials.length > 0 && (
        <section className="container-page pb-12 pt-16">
          <TestimonialsCarousel
            items={home.testimonials}
            title={t("testimonialsTitle")}
            text={t("testimonialsText")}
            prevLabel={t("previous")}
            nextLabel={t("next")}
          />
        </section>
      )}

      {/* ---- Payment partners --------------------------------------------- */}
      <section className="bg-brand-50 py-8">
        <div className="container-page flex flex-col gap-6 lg:flex-row lg:items-center">
          <h2 className="shrink-0 font-display text-xl font-extrabold text-ink-900 lg:border-r lg:border-brand-200 lg:pr-10">
            {t("partnersTitle")}
          </h2>
          <PaymentLogos className="flex-1" />
        </div>
      </section>

      {/* ---- Newsletter --------------------------------------------------- */}
      <section className="bg-brand-800">
        <div className="container-page flex flex-col gap-6 py-10 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-center gap-5 text-white">
            <span className="grid size-14 shrink-0 place-items-center rounded-2xl bg-white/10 ring-1 ring-white/20">
              <Mail className="size-7" aria-hidden />
            </span>
            <div>
              <h2 className="font-display text-2xl font-extrabold">{t("newsTitle")}</h2>
              <p className="mt-1 text-sm text-brand-100">{t("newsText")}</p>
            </div>
          </div>
          <div className="w-full max-w-xl">
            <NewsletterForm />
          </div>
        </div>
      </section>
    </>
  );
}
