import Image from "next/image";
import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { ArrowRight, CalendarDays, ChevronRight, SearchX } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { ButtonLink } from "@/components/ui/Button";
import { EventCard } from "@/components/events/EventCard";
import { CategoryChips } from "@/components/events/CategoryChips";
import { EventFiltersPanel } from "@/components/events/EventFiltersPanel";
import { SortSelect } from "@/components/events/SortSelect";
import { Pagination } from "@/components/events/Pagination";
import { HeroSearch } from "@/components/home/HeroSearch";
import { getEvents } from "@/lib/events";
import { parseFilters } from "@/lib/event-filters";
import heroImage from "../../../../../public/images/events-hero.jpg";
import ctaImage from "../../../../../public/images/events-cta.jpg";

type Props = {
  params: Promise<{ locale: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "events" });
  return { title: t("metaTitle"), description: t("subtitle") };
}

/** Screen 02: events listing with search, category tiles, filter sidebar, sort and paging. */
export default async function EventsPage({ params, searchParams }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("events");
  const filters = parseFilters(await searchParams);
  const list = await getEvents(locale, filters);

  const events = list?.data ?? [];
  const meta = list?.meta;
  const facets = meta?.facets ?? { cities: [], categories: {}, max_price: 0 };

  // Filters the search bar does not show, so a new search keeps them.
  const keep: Record<string, string> = {};
  if (filters.categories.length) keep.category = filters.categories.join(",");
  if (filters.max_price) keep.max_price = String(filters.max_price);
  if (filters.sort !== "date") keep.sort = filters.sort;

  return (
    <>
      {/* ---- Hero ---------------------------------------------------------- */}
      <section className="relative isolate overflow-hidden bg-brand-950">
        <Image
          src={heroImage}
          alt=""
          priority
          placeholder="blur"
          fill
          sizes="100vw"
          className="-z-10 object-cover object-[65%_center] lg:object-right"
        />
        <div
          className="absolute inset-0 -z-10 bg-gradient-to-r from-brand-950/95 via-brand-950/70 to-brand-950/20 max-lg:from-brand-950/90 max-lg:via-brand-950/80"
          aria-hidden
        />
        <div className="container-page pb-24 pt-8 sm:pb-28 sm:pt-10">
          <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-sm text-brand-200">
            <Link href="/" className="hover:text-white">{t("breadcrumbHome")}</Link>
            <ChevronRight className="size-4 text-brand-400" aria-hidden />
            <span className="text-white" aria-current="page">{t("metaTitle")}</span>
          </nav>
          <h1 className="mt-4 font-display text-4xl font-extrabold tracking-tight text-white sm:text-5xl">
            {t("title")}{" "}
            <span className="bg-gradient-to-r from-fuchsia-400 via-brand-300 to-violet-200 bg-clip-text text-transparent">
              {t("titleHighlight")}
            </span>
          </h1>
          <p className="mt-3 max-w-xl text-base leading-relaxed text-brand-100">{t("subtitle")}</p>
        </div>
      </section>

      <div className="container-page">
        {/* ---- Search ------------------------------------------------------ */}
        <div className="relative z-10 -mt-14">
          <HeroSearch
            key={`${filters.q}|${filters.city}|${filters.date}`}
            cities={facets.cities}
            initial={{ q: filters.q, city: filters.city, date: filters.date }}
            keep={keep}
          />
        </div>

        {/* ---- Category tiles ------------------------------------------------ */}
        <div className="mt-8">
          <CategoryChips filters={filters} />
        </div>

        {/* ---- Filters + results ---------------------------------------------- */}
        <div className="mt-10 grid grid-cols-1 gap-6 lg:grid-cols-[280px_minmax(0,1fr)] lg:gap-8">
          <EventFiltersPanel
            variant="desktop"
            filters={filters}
            cities={facets.cities}
            counts={facets.categories}
            maxPrice={facets.max_price}
          />

          <section aria-labelledby="results-title" className="min-w-0">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
                <h2 id="results-title" className="whitespace-nowrap font-display text-2xl font-extrabold text-ink-900 sm:text-[28px]">
                  {t("allEvents")}
                </h2>
                <span className="whitespace-nowrap rounded-full bg-brand-100 px-3 py-1 text-xs font-bold text-brand-700">
                  {t("found", { count: meta?.total ?? 0 })}
                </span>
              </div>
              <div className="flex w-full items-center justify-between gap-3 sm:w-auto">
                <EventFiltersPanel
                  variant="mobile"
                  filters={filters}
                  cities={facets.cities}
                  counts={facets.categories}
                  maxPrice={facets.max_price}
                />
                <SortSelect filters={filters} />
              </div>
            </div>

            {events.length > 0 ? (
              <ul className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-3">
                {events.map((event) => (
                  <li key={event.id} className="min-w-0">
                    <EventCard event={event} />
                  </li>
                ))}
              </ul>
            ) : (
              <div className="mt-6 flex flex-col items-center rounded-2xl border border-dashed border-ink-200 bg-white px-6 py-14 text-center">
                <span className="grid size-14 place-items-center rounded-2xl bg-brand-50 text-brand-600">
                  <SearchX className="size-7" aria-hidden />
                </span>
                <h3 className="mt-4 font-display text-lg font-bold text-ink-900">{t("emptyTitle")}</h3>
                <p className="mt-1 max-w-sm text-sm text-ink-500">{t("empty")}</p>
                <ButtonLink href="/events" variant="outline" className="mt-6">
                  {t("reset")}
                </ButtonLink>
              </div>
            )}

            {meta && <Pagination filters={{ ...filters, page: meta.current_page }} last={meta.last_page} />}
          </section>
        </div>

        {/* ---- Organizer CTA ------------------------------------------------ */}
        <section className="relative isolate my-16 overflow-hidden rounded-3xl bg-brand-900 text-white shadow-[0_20px_50px_rgb(46_16_101/0.3)]">
          <Image src={ctaImage} alt="" placeholder="blur" fill sizes="(min-width: 1440px) 1340px, 95vw" className="-z-10 object-cover object-[right_center]" />
          <div className="absolute inset-0 -z-10 bg-gradient-to-r from-brand-950/40 via-brand-900/10 to-transparent" aria-hidden />
          <div className="flex flex-col gap-6 px-6 py-8 sm:px-10 md:flex-row md:items-center md:justify-between">
            <div className="flex items-start gap-5">
              <span className="grid size-14 shrink-0 place-items-center rounded-2xl bg-white/10 ring-1 ring-white/20">
                <CalendarDays className="size-7" strokeWidth={1.6} aria-hidden />
              </span>
              <div>
                <h2 className="font-display text-2xl font-extrabold sm:text-[28px]">{t("ctaTitle")}</h2>
                <p className="mt-1 max-w-xl text-sm text-brand-100">{t("ctaText")}</p>
              </div>
            </div>
            <ButtonLink href="/auth/register?type=organizer" variant="white" size="lg" className="shrink-0 text-brand-700">
              {t("ctaButton")}
              <ArrowRight className="size-4" aria-hidden />
            </ButtonLink>
          </div>
        </section>
      </div>
    </>
  );
}
