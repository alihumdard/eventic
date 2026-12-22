import type { Metadata } from "next";
import Image from "next/image";
import { getTranslations, setRequestLocale } from "next-intl/server";
import {
  ArrowRight,
  BadgePercent,
  CalendarPlus,
  Check,
  CheckCircle2,
  ChevronRight,
  Crown,
  Layers,
  QrCode,
  ShieldCheck,
  Ticket,
  TicketPlus,
  Unlock,
  type LucideIcon,
} from "lucide-react";
import { Link } from "@/i18n/navigation";
import { site } from "@/lib/site";
import { formatFcfa } from "@/lib/format";
import { cn } from "@/lib/cn";
import { ButtonLink } from "@/components/ui/Button";
import heroImage from "../../../../../public/images/about-hero.jpg";
import laptopImage from "../../../../../public/images/organizers-laptop.webp";
import ctaImage from "../../../../../public/images/events-cta.jpg";

type Props = { params: Promise<{ locale: string }> };

const REGISTER = "/auth/register?type=organizer";
const EXAMPLE_PRICE = 5000;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "pricing" });
  return { title: t("metaTitle"), description: t("metaDescription") };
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

type Plan = {
  key: "create" | "commission" | "custom";
  icon: LucideIcon;
  value: string;
  href: string;
  featured?: boolean;
};

export default async function PricingPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("pricing");
  const nav = await getTranslations("nav");

  const rate = site.commissionRate;
  const fee = Math.round((EXAMPLE_PRICE * rate) / 100);
  const percent = new Intl.NumberFormat(locale === "en" ? "en-GB" : "fr-FR").format(rate) + (locale === "en" ? "%" : "\u202f%");

  const strip = [
    { icon: Unlock, key: "free" },
    { icon: ShieldCheck, key: "secure" },
    { icon: QrCode, key: "qr" },
    { icon: BadgePercent, key: "noSub" },
  ] as const;

  const plans: Plan[] = [
    { key: "create", icon: TicketPlus, value: formatFcfa(0, locale), href: REGISTER },
    { key: "commission", icon: Crown, value: percent, href: REGISTER, featured: true },
    { key: "custom", icon: Layers, value: t("plans.custom.value"), href: "/contact?subject=organizer#contact-form" },
  ];

  return (
    <>
      {/* ---- Hero ------------------------------------------------------ */}
      <section className="relative isolate overflow-hidden bg-brand-950">
        <Image src={heroImage} alt="" priority placeholder="blur" fill sizes="100vw" className="-z-10 object-cover object-[72%_center] lg:object-right" />
        <div
          className="absolute inset-0 -z-10 bg-gradient-to-b from-brand-950/55 via-brand-950/50 to-brand-950/80 lg:bg-gradient-to-r lg:from-brand-950/95 lg:from-25% lg:via-brand-950/50 lg:via-50% lg:to-transparent"
          aria-hidden
        />
        <div className="container-page flex min-h-[460px] flex-col justify-center pb-24 pt-10 sm:min-h-[420px] sm:pb-24 sm:pt-14 lg:min-h-[400px]">
          <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 text-sm text-brand-200">
            <Link href="/" className="hover:text-white">{nav("home")}</Link>
            <ChevronRight className="size-4 text-brand-400" aria-hidden />
            <span className="text-white">{t("breadcrumb")}</span>
          </nav>
          <h1 className="mt-5 max-w-2xl font-display text-4xl font-extrabold leading-[1.1] tracking-tight text-white sm:text-5xl lg:text-[52px]">
            {t("titleA")}{" "}
            <span className="bg-gradient-to-r from-fuchsia-400 via-brand-400 to-violet-300 bg-clip-text text-transparent">{t("titleB")}</span>
          </h1>
          <p className="mt-4 max-w-lg text-base leading-relaxed text-brand-100">{t("heroText", { rate })}</p>
          <div className="mt-7 flex flex-wrap gap-3">
            <ButtonLink href={REGISTER} size="lg" className="bg-gradient-to-r from-brand-500 to-fuchsia-600 hover:from-brand-600 hover:to-fuchsia-700">
              {t("ctaStart")}
              <ArrowRight className="size-4" aria-hidden />
            </ButtonLink>
            <a
              href="#pricing"
              className="inline-flex h-12 items-center justify-center gap-2 rounded-lg border border-white/80 px-6 text-[15px] font-semibold text-white transition hover:bg-white/10"
            >
              <Ticket className="size-4" aria-hidden />
              {t("ctaCompare")}
            </a>
          </div>
        </div>
      </section>

      {/* ---- Strip over the hero edge ----------------------------------- */}
      <div className="container-page relative z-10 -mt-12">
        <ul className="grid grid-cols-1 gap-5 rounded-2xl bg-white p-5 shadow-[0_16px_40px_rgb(46_16_101/0.10)] ring-1 ring-ink-100 sm:grid-cols-2 lg:grid-cols-4 lg:gap-0 lg:divide-x lg:divide-ink-200 lg:px-2">
          {strip.map(({ icon: Icon, key }) => (
            <li key={key} className="flex items-center gap-3 lg:px-5">
              <span className="grid size-12 shrink-0 place-items-center rounded-full bg-brand-100 text-brand-600">
                <Icon className="size-6" aria-hidden />
              </span>
              <div className="min-w-0 leading-tight">
                <p className="font-display text-sm font-bold text-ink-900">{t(`strip.${key}.title`)}</p>
                <p className="mt-0.5 text-[13px] text-ink-500">{t(`strip.${key}.text`)}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>

      {/* ---- Pricing ----------------------------------------------------- */}
      <section id="pricing" className="container-page scroll-mt-24 py-14 lg:py-16">
        <SectionTitle title={t("planTitle")} text={t("planText")} />
        <ul className="mt-12 grid grid-cols-1 items-stretch gap-12 sm:gap-10 lg:grid-cols-3 lg:gap-6">
          {plans.map(({ key, icon: Icon, value, href, featured }) => (
            <li
              key={key}
              className={cn(
                "relative flex flex-col rounded-3xl p-6 transition duration-300 ease-out hover:-translate-y-1.5 motion-reduce:transition-none motion-reduce:hover:translate-y-0 sm:p-7",
                featured
                  ? "bg-gradient-to-br from-brand-800 via-brand-700 to-purple-700 text-white shadow-[0_24px_50px_rgb(91_33_182/0.35)] lg:-my-4 lg:py-10"
                  : "bg-white shadow-[0_10px_30px_rgb(46_16_101/0.07)] ring-1 ring-ink-100 hover:shadow-[0_18px_40px_rgb(91_33_182/0.14)]",
              )}
            >
              {featured && (
                <span className="absolute -top-4 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-gradient-to-r from-brand-500 to-fuchsia-600 px-4 py-1.5 text-xs font-bold text-white shadow-md">
                  {t("popular")}
                </span>
              )}
              <div className="flex items-start gap-4">
                <span
                  className={cn(
                    "grid size-14 shrink-0 place-items-center rounded-full",
                    featured ? "bg-white/15 text-white ring-1 ring-white/25" : "bg-brand-100 text-brand-600",
                  )}
                >
                  <Icon className="size-7" strokeWidth={1.7} aria-hidden />
                </span>
                <div className="min-w-0">
                  <h3 className={cn("font-display text-xl font-extrabold", featured ? "text-white" : "text-ink-900")}>{t(`plans.${key}.name`)}</h3>
                  <p className={cn("mt-1 text-sm leading-snug", featured ? "text-brand-100" : "text-ink-500")}>{t(`plans.${key}.text`)}</p>
                </div>
              </div>

              <p className="mt-6 flex flex-col gap-1">
                <span className={cn("font-display text-[32px] font-extrabold leading-none tracking-tight sm:text-4xl", featured ? "text-white" : "text-ink-900")}>{value}</span>
                <span className={cn("text-sm", featured ? "text-brand-100" : "text-ink-500")}>{t(`plans.${key}.unit`)}</span>
              </p>
              {key === "commission" && (
                <p className="mt-3 rounded-xl bg-white/10 px-3 py-2 text-[13px] leading-snug text-brand-50 ring-1 ring-white/15">
                  {t("plans.commission.example", {
                    price: formatFcfa(EXAMPLE_PRICE, locale),
                    fee: formatFcfa(fee, locale),
                    net: formatFcfa(EXAMPLE_PRICE - fee, locale),
                  })}
                </p>
              )}

              <hr className={cn("my-6", featured ? "border-white/20" : "border-ink-100")} />
              <ul className="flex-1 space-y-3">
                {(t.raw(`plans.${key}.features`) as string[]).map((f) => (
                  <li key={f} className={cn("flex items-start gap-3 text-sm", featured ? "text-white" : "text-ink-800")}>
                    <Check className={cn("mt-0.5 size-4 shrink-0", featured ? "text-white" : "text-brand-600")} strokeWidth={3} aria-hidden />
                    {f}
                  </li>
                ))}
              </ul>

              <ButtonLink
                href={href}
                variant={featured ? "white" : "outline"}
                size="lg"
                className={cn("mt-8 w-full", featured ? "text-brand-700" : "border-brand-600 text-brand-700 hover:bg-brand-50")}
              >
                {t(`plans.${key}.cta`)}
                {featured && <ArrowRight className="size-4" aria-hidden />}
              </ButtonLink>
            </li>
          ))}
        </ul>
      </section>

      {/* ---- Everything included (header "Solutions" lands here) ------------ */}
      <section id="solutions" className="container-page scroll-mt-24 pb-14 lg:pb-16">
        <div className="grid grid-cols-1 items-center gap-8 rounded-3xl bg-gradient-to-r from-brand-50 via-white to-brand-50/60 p-6 ring-1 ring-brand-100 sm:p-8 lg:grid-cols-2 lg:gap-12 lg:p-10">
          <Image src={laptopImage} alt="" sizes="(min-width: 1024px) 45vw, 92vw" className="mx-auto w-full max-w-xl mix-blend-multiply" />
          <div>
            <SectionTitle title={t("includeTitle")} />
            <ul className="mt-6 space-y-3.5 pl-9 sm:pl-14">
              {(t.raw("include") as string[]).map((line) => (
                <li key={line} className="flex items-start gap-3 text-sm text-ink-800 sm:text-base">
                  <CheckCircle2 className="mt-0.5 size-5 shrink-0 fill-brand-600 text-white" aria-hidden />
                  {line}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* ---- Call to action ------------------------------------------------ */}
      <section className="pb-14 lg:pb-16">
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
