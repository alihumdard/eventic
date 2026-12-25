// Screen 14: checkout (PDF section 8.1). Tickets -> buyer details -> mobile money payment.
// Mock 14 shows cards, PayPal, USD and a billing country: replaced with the 4 providers and FCFA (section 13).
import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { ChevronRight, Info } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { buttonClasses } from "@/components/ui/Button";
import { Checkout } from "@/components/checkout/Checkout";
import { getEvent } from "@/lib/events";
import heroImage from "../../../../../../public/images/event-hero-concert.jpg";

type Props = {
  params: Promise<{ locale: string; slug: string }>;
  searchParams: Promise<{ ticket?: string; qty?: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, slug } = await params;
  const event = await getEvent(locale, slug);
  const t = await getTranslations({ locale, namespace: "checkout" });
  return { title: event ? t("meta", { title: event.title }) : t("crumb"), robots: { index: false } };
}

export default async function CheckoutPage({ params, searchParams }: Props) {
  const { locale, slug } = await params;
  setRequestLocale(locale);
  const event = await getEvent(locale, slug);
  if (!event) notFound();
  const sp = await searchParams;
  const t = await getTranslations("checkout");
  const blocked = event.demo ? t("demo") : !event.is_on_sale ? t("notOnSale") : null;

  return (
    <div className="bg-ink-50/60 pb-16">
      <section className="relative isolate overflow-hidden bg-brand-950">
        <Image src={heroImage} alt="" priority placeholder="blur" fill sizes="100vw" className="-z-10 object-cover object-[70%_center]" />
        <div
          className="absolute inset-0 -z-10 bg-gradient-to-b from-brand-950/80 via-brand-950/70 to-brand-950/90 lg:bg-gradient-to-r lg:from-brand-950 lg:from-30% lg:via-brand-950/70 lg:to-brand-950/20"
          aria-hidden
        />
        <div className="container-page pb-20 pt-6 sm:pb-24 sm:pt-8">
          <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 text-sm text-brand-200">
            <Link href="/events" className="hover:text-white">{t("crumbEvents")}</Link>
            <ChevronRight className="size-4 text-brand-400" aria-hidden />
            <Link href={`/events/${event.slug}`} className="line-clamp-1 max-w-[14rem] hover:text-white">{event.title}</Link>
            <ChevronRight className="size-4 text-brand-400" aria-hidden />
            <span className="text-white" aria-current="page">{t("crumb")}</span>
          </nav>
          <h1 className="mt-5 font-display text-[32px] font-extrabold leading-[1.1] tracking-tight text-white sm:text-5xl">
            {t("titleA")}{" "}
            <span className="bg-gradient-to-r from-fuchsia-400 via-brand-400 to-violet-300 bg-clip-text text-transparent">{t("titleB")}</span>
          </h1>
          <p className="mt-3 max-w-xl text-base leading-relaxed text-brand-100">{t("sub")}</p>
        </div>
      </section>

      <div className="container-page relative z-10 -mt-10 sm:-mt-12">
        {blocked ? (
          <div className="flex max-w-2xl flex-col items-start gap-4 rounded-2xl border border-brand-100 bg-white p-6 shadow-sm">
            <p className="flex items-start gap-3 text-ink-700">
              <Info className="mt-0.5 size-5 shrink-0 text-brand-600" aria-hidden />
              {blocked}
            </p>
            <Link href={`/events/${event.slug}`} className={buttonClasses("outline")}>{t("backToEvent")}</Link>
          </div>
        ) : (
          <Checkout event={event} initialTicket={Number(sp.ticket) || null} initialQty={Number(sp.qty) || 1} />
        )}
      </div>
    </div>
  );
}
