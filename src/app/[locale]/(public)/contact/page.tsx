import type { Metadata } from "next";
import Image from "next/image";
import { getTranslations, setRequestLocale } from "next-intl/server";
import {
  ArrowRight,
  CalendarDays,
  CalendarPlus,
  ChevronRight,
  ExternalLink,
  Handshake,
  Headphones,
  Mail,
  MapPin,
  Phone,
  Send,
} from "lucide-react";
import { Link } from "@/i18n/navigation";
import { site } from "@/lib/site";
import { ButtonLink } from "@/components/ui/Button";
import { FaqList } from "@/components/event/FaqList";
import { ContactForm } from "@/components/contact/ContactForm";
import { CONTACT_SUBJECTS, type ContactSubject } from "@/lib/contact";
import heroImage from "../../../../../public/images/about-hero.jpg";
import ctaImage from "../../../../../public/images/events-cta.jpg";

type Props = {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ subject?: string }>;
};

const MAP_QUERY = encodeURIComponent("Niamey, Niger");

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "contact" });
  return { title: t("metaTitle"), description: t("metaDescription") };
}

function SectionTitle({ title, text }: { title: string; text?: string }) {
  return (
    <div>
      <h2 className="flex items-start gap-3 font-display text-[22px] font-extrabold leading-tight text-ink-900 text-balance sm:gap-4 sm:text-3xl">
        <span className="mt-[0.55em] h-1 w-6 shrink-0 rounded-full bg-brand-600 sm:w-10" aria-hidden />
        {title}
      </h2>
      {text && <p className="mt-2 pl-9 text-sm leading-relaxed text-ink-600 sm:pl-14 sm:text-base">{text}</p>}
    </div>
  );
}

export default async function ContactPage({ params, searchParams }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const { subject } = await searchParams;
  const t = await getTranslations("contact");
  const nav = await getTranslations("nav");

  const preset = CONTACT_SUBJECTS.includes(subject as ContactSubject) ? (subject as ContactSubject) : undefined;

  const details = [
    { icon: Phone, title: t("phone"), value: site.phone, href: `tel:${site.phone.replace(/\s/g, "")}`, note: t("phoneNote") },
    { icon: Mail, title: t("email"), value: site.email, href: `mailto:${site.email}`, note: t("emailNote") },
    { icon: MapPin, title: t("office"), value: t("officeValue"), href: null, note: t("officeNote") },
  ];

  const ways = [
    { icon: Headphones, key: "support" },
    { icon: Handshake, key: "partnership" },
    { icon: CalendarDays, key: "organizer" },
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
        <div className="container-page flex min-h-[440px] flex-col justify-center py-10 sm:min-h-[400px] sm:py-14 lg:min-h-[380px]">
          <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 text-sm text-brand-200">
            <Link href="/" className="hover:text-white">{nav("home")}</Link>
            <ChevronRight className="size-4 text-brand-400" aria-hidden />
            <span className="text-white">{t("breadcrumb")}</span>
          </nav>
          <h1 className="mt-5 font-display text-4xl font-extrabold leading-[1.1] tracking-tight text-white sm:text-5xl lg:text-[56px]">
            {t("titleA")}
            {locale === "en" ? " " : ""}
            <span className="bg-gradient-to-r from-fuchsia-400 via-brand-400 to-violet-300 bg-clip-text text-transparent">{t("titleB")}</span>
          </h1>
          <p className="mt-4 max-w-md text-base leading-relaxed text-brand-100">{t("heroText")}</p>
          <div className="mt-7 flex flex-wrap gap-3">
            <a
              href="#contact-form"
              className="inline-flex h-12 items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-brand-500 to-fuchsia-600 px-6 text-[15px] font-semibold text-white shadow-sm transition hover:from-brand-600 hover:to-fuchsia-700"
            >
              <Send className="size-4" aria-hidden />
              {t("ctaMessage")}
            </a>
            <ButtonLink href="/contact?subject=support#contact-form" scroll={false} variant="outlineLight" size="lg">
              <Headphones className="size-4" aria-hidden />
              {t("ctaSupport")}
            </ButtonLink>
          </div>
        </div>
      </section>

      {/* ---- Details + form ------------------------------------------------ */}
      <section className="container-page grid grid-cols-1 gap-10 py-14 lg:grid-cols-[0.9fr_1.1fr] lg:gap-14 lg:py-16">
        <div className="flex flex-col">
          <SectionTitle title={t("touchTitle")} text={t("touchText")} />
          <ul className="mt-8 flex flex-1 flex-col gap-4 sm:pl-14">
            {details.map(({ icon: Icon, title, value, href, note }) => (
              <li
                key={title}
                className="group flex items-center gap-4 rounded-2xl lg:flex-1 bg-white p-4 shadow-[0_6px_20px_rgb(46_16_101/0.06)] ring-1 ring-ink-100 transition duration-300 ease-out hover:-translate-y-1 hover:shadow-[0_14px_30px_rgb(91_33_182/0.12)] motion-reduce:transition-none motion-reduce:hover:translate-y-0 sm:p-5"
              >
                <span className="grid size-14 shrink-0 place-items-center rounded-2xl bg-brand-100 text-brand-600 transition-colors duration-300 group-hover:bg-brand-600 group-hover:text-white">
                  <Icon className="size-6" aria-hidden />
                </span>
                <div className="min-w-0">
                  <h3 className="font-display text-lg font-bold text-ink-900">{title}</h3>
                  {href ? (
                    <a href={href} className="mt-0.5 block break-words text-base font-medium text-ink-800 hover:text-brand-700">
                      {value}
                    </a>
                  ) : (
                    <p className="mt-0.5 text-base font-medium text-ink-800">{value}</p>
                  )}
                  <p className="mt-0.5 text-sm text-ink-500">{note}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>

        <div
          id="contact-form"
          className="scroll-mt-24 rounded-3xl bg-white p-5 shadow-[0_20px_50px_rgb(46_16_101/0.10)] ring-1 ring-ink-100 sm:p-8"
        >
          <div className="mb-6 flex items-center gap-4">
            <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-brand-600 to-fuchsia-600 text-white shadow-[0_8px_20px_rgb(124_58_237/0.3)]">
              <Send className="size-5" aria-hidden />
            </span>
            <h2 className="font-display text-2xl font-extrabold text-ink-900 sm:text-[26px]">{t("formTitle")}</h2>
          </div>
          <ContactForm key={preset ?? "none"} defaultSubject={preset} />
        </div>
      </section>

      {/* ---- Other ways ----------------------------------------------------- */}
      <section className="container-page pb-14 lg:pb-16">
        <SectionTitle title={t("waysTitle")} />
        <ul className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-3">
          {ways.map(({ icon: Icon, key }) => (
            <li key={key}>
              <Link
                href={`/contact?subject=${key}#contact-form`}
                scroll={false}
                className="group flex h-full items-start gap-4 rounded-2xl border border-ink-200 bg-white p-5 transition duration-300 ease-out hover:-translate-y-1.5 hover:border-brand-300 hover:shadow-[0_14px_30px_rgb(91_33_182/0.14)] motion-reduce:transition-none motion-reduce:hover:translate-y-0"
              >
                <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-brand-100 text-brand-600 transition-colors duration-300 group-hover:bg-brand-600 group-hover:text-white">
                  <Icon className="size-6" aria-hidden />
                </span>
                <div className="min-w-0">
                  <h3 className="font-display text-base font-bold text-ink-900">{t(`ways.${key}.title`)}</h3>
                  <p className="mt-1 text-sm leading-relaxed text-ink-500">{t(`ways.${key}.text`)}</p>
                  <span className="mt-3 inline-flex items-center gap-1.5 text-sm font-bold text-brand-700">
                    {t(`ways.${key}.cta`)}
                    <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" aria-hidden />
                  </span>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      {/* ---- Map + FAQ ------------------------------------------------------ */}
      <section className="border-t border-ink-200 bg-white">
        <div className="container-page grid grid-cols-1 gap-12 py-14 lg:grid-cols-2 lg:gap-14 lg:py-16">
          <div className="min-w-0">
            <SectionTitle title={t("findTitle")} />
            <div className="mt-8 overflow-hidden rounded-2xl border border-ink-200">
              <iframe
                title={t("officeValue")}
                src={`https://maps.google.com/maps?q=${MAP_QUERY}&z=12&output=embed`}
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                className="h-72 w-full border-0 sm:h-80"
              />
              <div className="flex items-center justify-between gap-3 border-t border-ink-200 px-4 py-3">
                <span className="flex items-center gap-2 text-sm font-semibold text-ink-800">
                  <MapPin className="size-4 text-brand-600" aria-hidden />
                  {t("officeValue")}
                </span>
                <a
                  href={`https://www.google.com/maps/search/?api=1&query=${MAP_QUERY}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-1 text-sm font-semibold text-brand-700 hover:underline"
                >
                  {t("openMaps")}
                  <ExternalLink className="size-3.5" aria-hidden />
                </a>
              </div>
            </div>
          </div>
          <div className="min-w-0">
            <SectionTitle title={t("faqTitle")} text={t("faqText")} />
            <div className="mt-8">
              <FaqList items={t.raw("faqs") as { question: string; answer: string }[]} />
            </div>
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
