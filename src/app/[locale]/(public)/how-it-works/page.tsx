import type { Metadata } from "next";
import Image from "next/image";
import { getTranslations, setRequestLocale } from "next-intl/server";
import {
  ArrowRight,
  CalendarPlus,
  CheckCircle2,
  ChevronRight,
  Printer,
  QrCode,
  ScanLine,
  Search,
  ShieldCheck,
  Smartphone,
  Ticket,
  UserRound,
  UsersRound,
} from "lucide-react";
import { Link } from "@/i18n/navigation";
import { api } from "@/lib/api";
import { site } from "@/lib/site";
import { ButtonLink } from "@/components/ui/Button";
import { VideoShowcase, type Clip } from "@/components/how/VideoShowcase";
import heroImage from "../../../../../public/images/about-hero.jpg";
import detailImage from "../../../../../public/images/tools-dashboard.png";
import ctaImage from "../../../../../public/images/events-cta.jpg";

type Props = { params: Promise<{ locale: string }> };
type Videos = { video_url: string | null; clips: Clip[] };

const REGISTER = "/auth/register?type=organizer";

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "howItWorks" });
  return { title: t("metaTitle"), description: t("metaDescription") };
}

/** Videos are set by the super admin; without one (or without the API) the section stays hidden. */
async function getVideos(locale: string): Promise<Videos> {
  try {
    return await api<Videos>("/how-it-works", { locale, revalidate: 300 });
  } catch {
    return { video_url: null, clips: [] };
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

export default async function HowItWorksPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("howItWorks");
  const nav = await getTranslations("nav");
  const videos = await getVideos(locale);

  const roles = [
    { icon: UserRound, key: "organizer" },
    { icon: UsersRound, key: "buyer" },
    { icon: Printer, key: "boxOffice" },
    { icon: ScanLine, key: "gate" },
    { icon: ShieldCheck, key: "admin" },
  ] as const;

  const journey = [
    { icon: Search, key: "find" },
    { icon: Ticket, key: "choose" },
    { icon: Smartphone, key: "pay" },
    { icon: QrCode, key: "enter" },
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
          <h1 className="mt-5 max-w-2xl font-display text-4xl font-extrabold leading-[1.1] tracking-tight text-white sm:text-5xl lg:text-[56px]">
            {t("titleA")}{" "}
            <span className="bg-gradient-to-r from-fuchsia-400 via-brand-400 to-violet-300 bg-clip-text text-transparent">{t("titleB")}</span>
          </h1>
          <p className="mt-4 max-w-lg text-base leading-relaxed text-brand-100">{t("heroText")}</p>
          <div className="mt-7 flex flex-wrap gap-3">
            <ButtonLink href={REGISTER} size="lg" className="bg-gradient-to-r from-brand-500 to-fuchsia-600 hover:from-brand-600 hover:to-fuchsia-700">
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

      {/* ---- Who does what (the five roles) ------------------------------ */}
      <div className="container-page relative z-10 -mt-12">
        <section aria-label={t("rolesTitle")}>
          <ul className="grid grid-cols-2 gap-x-4 gap-y-5 rounded-2xl bg-white p-5 shadow-[0_16px_40px_rgb(46_16_101/0.10)] ring-1 ring-ink-100 sm:grid-cols-3 lg:grid-cols-5 lg:gap-0 lg:divide-x lg:divide-ink-200 lg:px-2">
            {roles.map(({ icon: Icon, key }) => (
              <li key={key} className="flex min-w-0 items-center gap-3 lg:px-4">
                <span className="grid size-11 shrink-0 place-items-center rounded-full bg-brand-100 text-brand-600 sm:size-12">
                  <Icon className="size-5 sm:size-6" aria-hidden />
                </span>
                <div className="min-w-0 leading-tight">
                  <p className="font-display text-[13px] font-bold text-ink-900 sm:text-sm">{t(`roles.${key}.title`)}</p>
                  <p className="mt-0.5 text-xs text-ink-500 sm:text-[13px]">{t(`roles.${key}.text`)}</p>
                </div>
              </li>
            ))}
          </ul>
        </section>
      </div>

      {/* ---- Attendee journey ---------------------------------------------- */}
      <section className="container-page py-14 lg:py-16">
        <SectionTitle title={t("journeyTitle")} text={t("journeyText")} />
        <ol className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4 lg:gap-8">
          {journey.map(({ icon: Icon, key }, i) => (
            <li
              key={key}
              className="group relative rounded-3xl bg-white p-6 shadow-[0_10px_30px_rgb(46_16_101/0.07)] ring-1 ring-ink-100 transition duration-300 ease-out hover:-translate-y-1.5 hover:shadow-[0_18px_40px_rgb(91_33_182/0.14)] hover:ring-brand-200 motion-reduce:transition-none motion-reduce:hover:translate-y-0"
            >
              <div className="flex items-center justify-between">
                <span className="grid size-14 place-items-center rounded-2xl bg-brand-100 text-brand-600 transition-colors duration-300 group-hover:bg-brand-600 group-hover:text-white">
                  <Icon className="size-7" strokeWidth={1.7} aria-hidden />
                </span>
                <span className="font-display text-5xl font-extrabold text-brand-100" aria-hidden>
                  0{i + 1}
                </span>
              </div>
              <h3 className="mt-5 font-display text-lg font-extrabold text-ink-900">{t(`journey.${key}.title`)}</h3>
              <p className="mt-2 text-sm leading-relaxed text-ink-600">
                {t(`journey.${key}.text`, { minutes: site.reservationMinutes })}
              </p>
              {i < journey.length - 1 && (
                <ArrowRight className="absolute -right-7 top-1/2 hidden size-5 -translate-y-1/2 text-brand-400 lg:block" aria-hidden />
              )}
            </li>
          ))}
        </ol>
      </section>

      {/* ---- For organizers, in detail ------------------------------------- */}
      <section className="border-t border-ink-200 bg-white">
        <div className="container-page grid grid-cols-1 items-center gap-10 py-14 lg:grid-cols-[1.05fr_0.95fr] lg:gap-12 lg:py-16">
          <Image src={detailImage} alt="" sizes="(min-width: 1024px) 50vw, 92vw" className="mx-auto w-full max-w-2xl mix-blend-multiply" />
          <div>
            <SectionTitle title={t("detailTitle")} />
            <ul className="mt-6 space-y-3.5 pl-9 sm:pl-14">
              {(t.raw("detail") as string[]).map((line) => (
                <li key={line} className="flex items-start gap-3 text-sm text-ink-800 sm:text-base">
                  <CheckCircle2 className="mt-0.5 size-5 shrink-0 fill-brand-600 text-white" aria-hidden />
                  {line.replace("{rate}", String(site.commissionRate))}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* ---- Watch it in action: only when the admin has set a video ------- */}
      {videos.video_url && (
        <section id="video" className="container-page scroll-mt-24 pt-14 lg:pt-16">
          <SectionTitle title={t("videoTitle")} text={t("videoText")} />
          <div className="mt-8">
            <VideoShowcase videoUrl={videos.video_url} clips={videos.clips} poster={heroImage.src} playLabel={t("play")} />
          </div>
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
