import type { Metadata } from "next";
import Image from "next/image";
import { getTranslations, setRequestLocale } from "next-intl/server";
import {
  ArrowRight,
  BarChart3,
  CalendarDays,
  CalendarPlus,
  CheckCircle2,
  ChevronRight,
  Megaphone,
  PlayCircle,
  Printer,
  QrCode,
  ShieldCheck,
  Ticket,
  UserRound,
  UsersRound,
} from "lucide-react";
import { Link } from "@/i18n/navigation";
import { api } from "@/lib/api";
import type { HomeData } from "@/lib/types";
import { demoHome, usesDemoData } from "@/lib/demo";
import { ButtonLink } from "@/components/ui/Button";
import { TestimonialsCarousel } from "@/components/home/TestimonialsCarousel";
import heroImage from "../../../../../public/images/about-hero.jpg";
import whyImage from "../../../../../public/images/organizers-why.webp";
import ctaImage from "../../../../../public/images/events-cta.jpg";

type Props = { params: Promise<{ locale: string }> };

const REGISTER = "/auth/register?type=organizer";
const EMPTY: Pick<HomeData, "stats" | "testimonials"> = { stats: { events: 0, tickets_sold: 0, organizers: 0 }, testimonials: [] };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "organizers" });
  return { title: t("metaTitle"), description: t("metaDescription") };
}

/** Real figures and approved testimonials only (section 13). */
async function getHome(locale: string): Promise<Pick<HomeData, "stats" | "testimonials">> {
  try {
    return await api<HomeData>("/home", { locale, revalidate: 300 });
  } catch {
    return usesDemoData ? demoHome(locale) : EMPTY;
  }
}

function SectionTitle({ title, text }: { title: string; text?: string }) {
  return (
    <div>
      <h2 className="flex items-start gap-3 text-balance font-display text-[22px] font-extrabold leading-tight text-ink-900 sm:gap-4 sm:text-3xl">
        <span className="mt-[0.55em] h-1 w-6 shrink-0 rounded-full bg-brand-600 sm:w-10" aria-hidden />
        {title}
      </h2>
      {text && <p className="mt-2 pl-9 text-sm leading-relaxed text-ink-600 sm:pl-14 sm:text-base">{text}</p>}
    </div>
  );
}

export default async function OrganizersPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("organizers");
  const th = await getTranslations("home");
  const nav = await getTranslations("nav");
  const home = await getHome(locale);

  const number = new Intl.NumberFormat(locale === "en" ? "en-GB" : "fr-FR");
  const stats = [
    { icon: CalendarDays, value: number.format(home.stats?.events ?? 0), label: th("stats.events") },
    { icon: UsersRound, value: number.format(home.stats?.organizers ?? 0), label: th("stats.organizers") },
    { icon: Ticket, value: number.format(home.stats?.tickets_sold ?? 0), label: th("stats.tickets") },
    { icon: ShieldCheck, value: th("stats.signedValue"), label: th("stats.signed") },
  ];

  const strip = [
    { icon: Ticket, key: "sell" },
    { icon: QrCode, key: "access" },
    { icon: BarChart3, key: "reports" },
    { icon: UsersRound, key: "attendees" },
    { icon: Megaphone, key: "promote" },
  ] as const;

  const tools = [
    { icon: CalendarDays, key: "events" },
    { icon: Ticket, key: "ticketing" },
    { icon: QrCode, key: "access" },
    { icon: Printer, key: "pos" },
    { icon: BarChart3, key: "reports" },
    { icon: UserRound, key: "attendees" },
  ] as const;

  return (
    <>
      {/* ---- Hero ------------------------------------------------------ */}
      <section className="relative isolate overflow-hidden bg-brand-950">
        <Image src={heroImage} alt="" priority placeholder="blur" fill sizes="100vw" className="-z-10 object-cover object-[72%_center] lg:object-right" />
        <div
          className="absolute inset-0 -z-10 bg-gradient-to-b from-brand-950/55 via-brand-950/50 to-brand-950/80 lg:bg-gradient-to-r lg:from-brand-950/95 lg:from-25% lg:via-brand-950/50 lg:via-50% lg:to-transparent"
          aria-hidden
        />
        <div className="container-page flex min-h-[460px] flex-col justify-center pb-24 pt-10 sm:min-h-[420px] sm:pt-14 lg:min-h-[400px]">
          <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 text-sm text-brand-200">
            <Link href="/" className="hover:text-white">{nav("home")}</Link>
            <ChevronRight className="size-4 text-brand-400" aria-hidden />
            <span className="text-white">{t("breadcrumb")}</span>
          </nav>
          <h1 className="mt-5 max-w-2xl font-display text-4xl font-extrabold leading-[1.1] tracking-tight text-white sm:text-5xl lg:text-[52px]">
            {t("titleA")}{" "}
            <span className="bg-gradient-to-r from-fuchsia-400 via-brand-400 to-violet-300 bg-clip-text text-transparent">{t("titleB")}</span>
          </h1>
          <p className="mt-4 max-w-lg text-base leading-relaxed text-brand-100">{t("heroText")}</p>
          <div className="mt-7 flex flex-wrap gap-3">
            <ButtonLink href={REGISTER} size="lg" className="bg-gradient-to-r from-brand-500 to-fuchsia-600 hover:from-brand-600 hover:to-fuchsia-700">
              {t("ctaCreate")}
              <ArrowRight className="size-4" aria-hidden />
            </ButtonLink>
            <ButtonLink href="/#how-it-works" variant="outlineLight" size="lg">
              <PlayCircle className="size-4" aria-hidden />
              {t("ctaHow")}
            </ButtonLink>
          </div>
        </div>
      </section>

      {/* ---- Strip over the hero edge ----------------------------------- */}
      <div className="container-page relative z-10 -mt-12">
        <ul className="grid grid-cols-2 gap-x-4 gap-y-5 rounded-2xl bg-white p-5 shadow-[0_16px_40px_rgb(46_16_101/0.10)] ring-1 ring-ink-100 sm:grid-cols-3 lg:grid-cols-5 lg:gap-0 lg:divide-x lg:divide-ink-200 lg:px-2">
          {strip.map(({ icon: Icon, key }) => (
            <li key={key} className="flex min-w-0 items-center gap-3 lg:px-4">
              <span className="grid size-11 shrink-0 place-items-center rounded-full bg-brand-100 text-brand-600 sm:size-12">
                <Icon className="size-5 sm:size-6" aria-hidden />
              </span>
              <div className="min-w-0 leading-tight">
                <p className="font-display text-[13px] font-bold text-ink-900 sm:text-sm">{t(`strip.${key}.title`)}</p>
                <p className="mt-0.5 text-xs text-ink-500 sm:text-[13px]">{t(`strip.${key}.text`)}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>

      {/* ---- Why choose ------------------------------------------------- */}
      <section className="container-page grid grid-cols-1 items-center gap-10 py-14 lg:grid-cols-[0.95fr_1.05fr] lg:gap-12 lg:py-16">
        <div>
          <SectionTitle title={t("whyTitle")} />
          <ul className="mt-6 space-y-3.5 pl-9 sm:pl-14">
            {(t.raw("why") as string[]).map((line) => (
              <li key={line} className="flex items-start gap-3 text-sm text-ink-800 sm:text-base">
                <CheckCircle2 className="mt-0.5 size-5 shrink-0 fill-brand-600 text-white" aria-hidden />
                {line}
              </li>
            ))}
          </ul>
        </div>
        <Image src={whyImage} alt="" sizes="(min-width: 1024px) 50vw, 92vw" className="mx-auto w-full max-w-2xl mix-blend-multiply" />
      </section>

      {/* ---- Tools (header "Solutions" lands here) ------------------------- */}
      <section id="solutions" className="container-page scroll-mt-24 pb-14 lg:pb-16">
        <SectionTitle title={t("toolsTitle")} text={t("toolsText")} />
        <ul className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {tools.map(({ icon: Icon, key }) => (
            <li
              key={key}
              className="group flex items-center gap-4 rounded-2xl bg-white p-5 shadow-[0_6px_20px_rgb(46_16_101/0.06)] ring-1 ring-ink-100 transition duration-300 ease-out hover:-translate-y-1.5 hover:shadow-[0_14px_30px_rgb(91_33_182/0.14)] hover:ring-brand-200 motion-reduce:transition-none motion-reduce:hover:translate-y-0"
            >
              <span className="grid size-16 shrink-0 place-items-center rounded-full bg-brand-100 text-brand-600 transition-colors duration-300 group-hover:bg-brand-600 group-hover:text-white">
                <Icon className="size-7" strokeWidth={1.7} aria-hidden />
              </span>
              <div className="min-w-0">
                <h3 className="font-display text-base font-bold text-ink-900 sm:text-lg">{t(`tools.${key}.title`)}</h3>
                <p className="mt-1 text-sm leading-relaxed text-ink-500">{t(`tools.${key}.text`)}</p>
              </div>
            </li>
          ))}
        </ul>
      </section>

      {/* ---- Stats band: real figures from the API ---------------------- */}
      <section className="bg-gradient-to-r from-brand-800 via-brand-700 to-purple-700">
        <ul className="container-page grid grid-cols-2 gap-x-4 gap-y-6 py-7 text-white lg:grid-cols-4 lg:gap-0 lg:divide-x lg:divide-white/25">
          {stats.map(({ icon: Icon, value, label }) => (
            <li key={label} className="flex items-start gap-2.5 sm:items-center sm:gap-4 lg:justify-center lg:px-4">
              <Icon className="size-7 shrink-0 sm:size-9" strokeWidth={1.5} aria-hidden />
              <div className="min-w-0 leading-tight">
                <p className="font-display text-xl font-extrabold sm:text-2xl">{value}</p>
                <p className="mt-0.5 text-xs text-brand-100 sm:text-sm">{label}</p>
              </div>
            </li>
          ))}
        </ul>
      </section>

      {/* ---- Testimonials: only approved ones from the admin panel (section 13) ---- */}
      {home.testimonials.length > 0 && (
        <section className="container-page pt-14 lg:pt-16">
          <TestimonialsCarousel
            items={home.testimonials}
            title={t("testimonialsTitle")}
            text={t("testimonialsText")}
            prevLabel={th("previous")}
            nextLabel={th("next")}
          />
        </section>
      )}

      {/* ---- Call to action ------------------------------------------------ */}
      <section className="py-14 lg:py-16">
        <div className="container-page">
          <div className="relative isolate overflow-hidden rounded-3xl bg-brand-800 text-white">
            <Image src={ctaImage} alt="" placeholder="blur" fill sizes="(min-width: 1440px) 1340px, 95vw" className="-z-10 object-cover object-[right_center]" />
            <div className="absolute inset-0 -z-10 bg-gradient-to-r from-brand-950/40 via-brand-900/10 to-transparent max-md:bg-brand-950/40" aria-hidden />
            <div className="flex flex-col gap-6 px-6 py-8 sm:px-10 md:flex-row md:items-center md:justify-between">
              <div className="flex items-start gap-5">
                <span className="grid size-14 shrink-0 place-items-center rounded-2xl bg-white/10 ring-1 ring-white/20">
                  <CalendarPlus className="size-7" strokeWidth={1.6} aria-hidden />
                </span>
                <div>
                  <h2 className="font-display text-2xl font-extrabold sm:text-[28px]">{t("bannerTitle")}</h2>
                  <p className="mt-1 max-w-xl text-sm text-brand-100">{t("bannerText")}</p>
                </div>
              </div>
              <ButtonLink href={REGISTER} variant="white" size="lg" className="shrink-0 text-brand-700">
                {t("bannerCta")}
                <ArrowRight className="size-4" aria-hidden />
              </ButtonLink>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
