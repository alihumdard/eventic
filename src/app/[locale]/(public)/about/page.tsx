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
  Globe,
  Printer,
  QrCode,
  ShieldCheck,
  Smile,
  Ticket,
  UserRound,
  Users,
  UsersRound,
  Zap,
} from "lucide-react";
import { Link } from "@/i18n/navigation";
import { api } from "@/lib/api";
import type { HomeData } from "@/lib/types";
import { demoHome, usesDemoData } from "@/lib/demo";
import { ButtonLink } from "@/components/ui/Button";
import heroImage from "../../../../../public/images/about-hero.jpg";
import devicesImage from "../../../../../public/images/about-devices.webp";
import valuesImage from "../../../../../public/images/about-values.jpg";
import ctaImage from "../../../../../public/images/events-cta.jpg";

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "about" });
  return { title: t("metaTitle"), description: t("metaDescription") };
}

/** Real platform figures (section 13: never invented). */
async function getStats(locale: string): Promise<HomeData["stats"]> {
  try {
    return (await api<HomeData>("/home", { locale, revalidate: 300 })).stats;
  } catch {
    return usesDemoData ? demoHome(locale).stats : { events: 0, tickets_sold: 0, organizers: 0 };
  }
}

function SectionTitle({ title, text }: { title: string; text?: string }) {
  return (
    <div>
      <h2 className="flex items-center gap-3 font-display text-2xl font-extrabold text-ink-900 sm:gap-4 sm:text-3xl">
        <span className="h-1 w-6 shrink-0 rounded-full bg-brand-600 sm:w-10" aria-hidden />
        {title}
      </h2>
      {text && <p className="mt-2 pl-9 text-sm text-ink-500 sm:pl-14">{text}</p>}
    </div>
  );
}

export default async function AboutPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("about");
  const th = await getTranslations("home");
  const nav = await getTranslations("nav");
  const s = await getStats(locale);

  const number = new Intl.NumberFormat(locale === "en" ? "en-GB" : "fr-FR");
  const stats = [
    { icon: CalendarDays, value: number.format(s?.events ?? 0), label: th("stats.events") },
    { icon: UsersRound, value: number.format(s?.tickets_sold ?? 0), label: th("stats.tickets") },
    { icon: UserRound, value: number.format(s?.organizers ?? 0), label: th("stats.organizers") },
    { icon: ShieldCheck, value: th("stats.signedValue"), label: th("stats.signed") },
  ];

  const solutions = [
    { icon: CalendarDays, key: "events" },
    { icon: Ticket, key: "online" },
    { icon: Printer, key: "pos" },
    { icon: QrCode, key: "access" },
    { icon: BarChart3, key: "reports" },
    { icon: Globe, key: "bilingual" },
  ] as const;

  const values = [
    { icon: ShieldCheck, key: "security" },
    { icon: Users, key: "reliability" },
    { icon: Zap, key: "simplicity" },
    { icon: Smile, key: "inclusivity" },
  ] as const;

  return (
    <>
      {/* ---- Hero ------------------------------------------------------ */}
      <section className="relative isolate overflow-hidden bg-brand-950">
        <Image
          src={heroImage}
          alt=""
          priority
          placeholder="blur"
          fill
          sizes="100vw"
          className="-z-10 object-cover object-[72%_top] lg:object-right"
        />
        <div
          className="absolute inset-0 -z-10 bg-gradient-to-b from-brand-950/40 from-10% via-brand-950/70 via-45% to-brand-950/95 lg:bg-gradient-to-r lg:from-brand-950/95 lg:from-25% lg:via-brand-950/50 lg:via-50% lg:to-transparent"
          aria-hidden
        />
        <div className="container-page py-10 sm:py-14 lg:flex lg:min-h-[380px] lg:flex-col lg:justify-center">
          <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 text-sm text-brand-200">
            <Link href="/" className="hover:text-white">{nav("home")}</Link>
            <ChevronRight className="size-4 text-brand-400" aria-hidden />
            <span className="text-white">{t("breadcrumb")}</span>
          </nav>
          {/* Phones: leave the stage and the raised hands visible above the text. */}
          <div className="h-36 sm:h-44 lg:hidden" aria-hidden />
          <h1 className="mt-5 font-display text-4xl font-extrabold leading-[1.1] tracking-tight text-white sm:text-5xl lg:text-[56px]">
            {t("titleA")}{" "}
            <span className="bg-gradient-to-r from-fuchsia-400 via-brand-400 to-violet-300 bg-clip-text text-transparent">{t("titleB")}</span>
          </h1>
          <p className="mt-4 max-w-md text-base leading-relaxed text-brand-100">{t("heroText")}</p>
          <div className="mt-7 flex flex-wrap gap-3">
            <ButtonLink href="/auth/register?type=organizer" size="lg" className="bg-gradient-to-r from-brand-500 to-fuchsia-600 hover:from-brand-600 hover:to-fuchsia-700">
              {t("ctaCreate")}
              <ArrowRight className="size-4" aria-hidden />
            </ButtonLink>
            <ButtonLink href="/events" variant="outlineLight" size="lg">
              <Ticket className="size-4" aria-hidden />
              {t("ctaEvents")}
            </ButtonLink>
          </div>
        </div>
      </section>

      {/* ---- Mission ------------------------------------------------------ */}
      <section className="container-page grid grid-cols-1 items-center gap-10 py-14 lg:grid-cols-2 lg:gap-14 lg:py-16">
        <div className="relative mx-auto w-full max-w-xl">
          <div className="absolute inset-x-6 inset-y-8 -z-10 -skew-x-6 rounded-[2rem] bg-gradient-to-br from-brand-200 via-brand-100 to-fuchsia-100" aria-hidden />
          <Image src={devicesImage} alt="" placeholder="blur" sizes="(min-width: 1024px) 45vw, 92vw" className="w-full drop-shadow-xl" />
        </div>
        <div className="lg:border-l lg:border-ink-200 lg:pl-12">
          <SectionTitle title={t("missionTitle")} />
          <div className="pl-9 sm:pl-14">
            <p className="mt-3 text-base leading-relaxed text-ink-700">{t("missionText")}</p>
            <ul className="mt-5 space-y-3">
              {(t.raw("mission") as string[]).map((line) => (
                <li key={line} className="flex items-start gap-3 text-sm text-ink-800 sm:text-base">
                  <CheckCircle2 className="mt-0.5 size-5 shrink-0 fill-brand-600 text-white" aria-hidden />
                  {line}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* ---- Stats band: real figures from the API ---------------------- */}
      <section className="container-page">
        <ul className="grid grid-cols-2 gap-x-4 gap-y-6 rounded-2xl bg-gradient-to-r from-brand-800 via-brand-700 to-purple-700 px-4 py-6 text-white shadow-[0_10px_30px_rgb(46_16_101/0.25)] ring-1 ring-white/10 sm:px-6 lg:py-5 lg:grid-cols-4 lg:gap-0 lg:divide-x lg:divide-white/25 lg:px-4">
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

      {/* ---- Solutions ---------------------------------------------------- */}
      <section className="container-page py-14 lg:py-16">
        <SectionTitle title={t("solutionsTitle")} text={t("solutionsText")} />
        <ul className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
          {solutions.map(({ icon: Icon, key }) => (
            <li
              key={key}
              className="group flex min-h-[140px] flex-col items-center justify-start gap-3 rounded-2xl border border-ink-200 bg-white px-3 pb-5 pt-6 text-center transition duration-300 ease-out hover:-translate-y-1.5 hover:border-brand-300 hover:shadow-[0_14px_30px_rgb(91_33_182/0.14)] motion-reduce:transition-none motion-reduce:hover:translate-y-0"
            >
              <span className="grid size-14 shrink-0 place-items-center rounded-full bg-brand-100 text-brand-600 transition-colors duration-300 group-hover:bg-brand-600 group-hover:text-white">
                <Icon className="size-7" strokeWidth={1.7} aria-hidden />
              </span>
              <span className="font-display text-sm font-bold leading-snug text-ink-900">{t(`solutions.${key}`)}</span>
            </li>
          ))}
        </ul>
      </section>

      {/* ---- Values ------------------------------------------------------- */}
      <section className="border-t border-ink-200 bg-white">
        <div className="container-page grid grid-cols-1 items-center gap-10 py-14 lg:grid-cols-[1.1fr_1fr] lg:gap-14 lg:py-16">
          <div>
            <SectionTitle title={t("valuesTitle")} text={t("valuesText")} />
            <ul className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2">
              {values.map(({ icon: Icon, key }) => (
                <li key={key} className="flex items-start gap-4">
                  <span className="grid size-12 shrink-0 place-items-center rounded-xl border border-brand-100 bg-brand-50 text-brand-600">
                    <Icon className="size-6" aria-hidden />
                  </span>
                  <div className="min-w-0">
                    <h3 className="font-display text-base font-bold text-ink-900">{t(`values.${key}.title`)}</h3>
                    <p className="mt-1 text-sm leading-relaxed text-ink-500">{t(`values.${key}.text`)}</p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
          <div className="relative aspect-[16/10] overflow-hidden rounded-3xl shadow-[0_16px_40px_rgb(46_16_101/0.25)]">
            <Image src={valuesImage} alt="" placeholder="blur" fill sizes="(min-width: 1024px) 45vw, 92vw" className="object-cover" />
          </div>
        </div>
      </section>

      {/* ---- Call to action ------------------------------------------------ */}
      <section className="bg-white pb-14 lg:pb-16">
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
              <ButtonLink href="/auth/register?type=organizer" variant="white" size="lg" className="shrink-0 text-brand-700">
                {t("ctaCreate")}
                <ArrowRight className="size-4" aria-hidden />
              </ButtonLink>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
