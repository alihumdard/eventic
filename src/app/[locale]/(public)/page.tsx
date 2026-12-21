import Image from "next/image";
import { getTranslations, setRequestLocale } from "next-intl/server";
import {
  ArrowRight,
  BarChart3,
  CalendarDays,
  CheckCircle2,
  Globe,
  Languages,
  Layers,
  Mail,
  Percent,
  Printer,
  QrCode,
  Quote,
  ScanLine,
  ShieldCheck,
  Smartphone,
  UserRoundCheck,
  Zap,
} from "lucide-react";
import { api } from "@/lib/api";
import type { HomeData } from "@/lib/types";
import { ButtonLink } from "@/components/ui/Button";
import { EventCard } from "@/components/events/EventCard";
import { HeroSearch } from "@/components/home/HeroSearch";
import { NewsletterForm } from "@/components/home/NewsletterForm";
import { PaymentLogos } from "@/components/PaymentLogos";
import heroImage from "../../../../public/images/hero.png";
import whyImage from "../../../../public/images/why-happy-buyer.png";
import toolsImage from "../../../../public/images/tools-dashboard.png";

const EMPTY: HomeData = { featured: [], upcoming: [], categories: {}, cities: [], testimonials: [], partners: [] };

async function getHome(locale: string): Promise<HomeData> {
  try {
    return await api<HomeData>("/home", { locale, revalidate: 60 });
  } catch {
    return EMPTY; // The page still renders when the API is down.
  }
}

function SectionTitle({ title, text, light = false }: { title: string; text?: string; light?: boolean }) {
  return (
    <div>
      <h2 className={`flex items-center gap-4 font-display text-2xl font-extrabold sm:text-3xl ${light ? "text-white" : "text-ink-900"}`}>
        <span className="h-1 w-10 shrink-0 rounded-full bg-brand-600" aria-hidden />
        {title}
      </h2>
      {text && <p className={`mt-2 pl-14 text-sm ${light ? "text-brand-100" : "text-ink-500"}`}>{text}</p>}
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

  const facts = [
    { icon: Percent, key: "commission" },
    { icon: Smartphone, key: "providers" },
    { icon: Languages, key: "languages" },
    { icon: ScanLine, key: "validation" },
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
          className="-z-10 object-cover object-[70%_center] lg:object-right"
        />
        <div className="absolute inset-0 -z-10 bg-gradient-to-r from-brand-950 via-brand-950/85 to-brand-950/10 lg:via-brand-950/60" aria-hidden />
        <div className="container-page pb-28 pt-14 sm:pt-20 lg:pb-32">
          <div className="max-w-xl">
            <p className="inline-flex items-center gap-2 rounded-md bg-brand-600/40 px-3 py-1.5 text-xs font-semibold text-brand-100 ring-1 ring-brand-400/40 backdrop-blur">
              <CalendarDays className="size-3.5" aria-hidden />
              {t("badge")}
            </p>
            <h1 className="mt-5 font-display text-4xl font-extrabold leading-[1.1] tracking-tight text-white sm:text-5xl">
              {t("heroTitle")}{" "}
              <span className="bg-gradient-to-r from-fuchsia-400 via-brand-400 to-violet-300 bg-clip-text text-transparent">
                {t("heroHighlight")}
              </span>
            </h1>
            <p className="mt-5 max-w-lg text-base leading-relaxed text-brand-100">{t("heroText")}</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <ButtonLink href="/events" size="lg" className="bg-gradient-to-r from-brand-500 to-fuchsia-600 hover:from-brand-600 hover:to-fuchsia-700">
                {t("explore")}
                <ArrowRight className="size-4" aria-hidden />
              </ButtonLink>
              <ButtonLink href="/auth/register?type=organizer" variant="outlineLight" size="lg">
                <CalendarDays className="size-4" aria-hidden />
                {t("createYourEvent")}
              </ButtonLink>
            </div>
          </div>
        </div>
      </section>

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
          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {events.map((e) => (
              <EventCard key={e.id} event={e} />
            ))}
          </div>
        ) : (
          <p className="mt-8 rounded-card border border-dashed border-ink-200 bg-white p-10 text-center text-ink-500">{t("noEvents")}</p>
        )}
      </section>

      {/* ---- Why choose + organizers CTA -------------------------------- */}
      <section className="bg-white py-16">
        <div className="container-page grid items-center gap-12 lg:grid-cols-[0.9fr_1.1fr_1fr]">
          <div>
            <SectionTitle title={t("whyTitle")} />
            <p className="mt-3 text-sm leading-relaxed text-ink-500">{t("whyText")}</p>
            <ul className="mt-6 space-y-3">
              {(t.raw("why") as string[]).map((line) => (
                <li key={line} className="flex items-center gap-3 text-sm font-medium text-ink-700">
                  <CheckCircle2 className="size-5 shrink-0 fill-brand-600 text-white" aria-hidden />
                  {line}
                </li>
              ))}
            </ul>
          </div>

          <Image
            src={whyImage}
            alt=""
            placeholder="blur"
            sizes="(min-width: 1024px) 30vw, 90vw"
            className="mx-auto w-full max-w-md"
          />

          <div className="relative overflow-hidden rounded-3xl bg-brand-gradient p-8 text-white shadow-xl">
            <div className="absolute -right-16 -top-16 size-56 rounded-full bg-white/10" aria-hidden />
            <div className="absolute -bottom-20 right-10 size-40 rounded-full bg-fuchsia-400/20" aria-hidden />
            <div className="relative">
              <span className="grid size-12 place-items-center rounded-xl bg-white/15 ring-1 ring-white/25">
                <CalendarDays className="size-6" aria-hidden />
              </span>
              <h3 className="mt-5 font-display text-2xl font-extrabold">{t("orgTitle")}</h3>
              <p className="mt-3 text-sm leading-relaxed text-brand-100">{t("orgText")}</p>
              <ButtonLink href="/auth/register?type=organizer" variant="white" className="mt-6">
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

      {/* ---- Facts band (platform facts from the spec, not invented figures) -- */}
      <section className="bg-brand-gradient">
        <ul className="container-page grid gap-8 py-10 sm:grid-cols-2 lg:grid-cols-4 lg:divide-x lg:divide-white/15">
          {facts.map(({ icon: Icon, key }) => (
            <li key={key} className="flex items-center gap-4 text-white lg:justify-center lg:px-4">
              <Icon className="size-10 shrink-0 text-brand-200" strokeWidth={1.5} aria-hidden />
              <div>
                <p className="font-display text-2xl font-extrabold">{t(`facts.${key}.value`)}</p>
                <p className="text-sm text-brand-100">{t(`facts.${key}.label`)}</p>
              </div>
            </li>
          ))}
        </ul>
      </section>

      {/* ---- Testimonials: only real, approved ones from the admin panel (section 13) -- */}
      {home.testimonials.length > 0 && (
        <section className="container-page py-16">
          <SectionTitle title={t("testimonialsTitle")} text={t("testimonialsText")} />
          <div className="mt-8 grid gap-6 md:grid-cols-3">
            {home.testimonials.slice(0, 3).map((item) => (
              <figure key={item.author_name + item.quote} className="rounded-card border border-ink-100 bg-white p-6 shadow-card">
                <Quote className="size-8 text-brand-200" aria-hidden />
                <blockquote className="mt-3 text-sm leading-relaxed text-ink-700">“{item.quote}”</blockquote>
                <figcaption className="mt-4">
                  <p className="font-display text-sm font-bold text-ink-900">{item.author_name}</p>
                  {item.author_role && <p className="text-xs text-ink-500">{item.author_role}</p>}
                </figcaption>
              </figure>
            ))}
          </div>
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
