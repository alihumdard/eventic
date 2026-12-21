import Image, { type StaticImageData } from "next/image";
import { getLocale, getTranslations } from "next-intl/server";
import { ArrowRight, Clock, Drama, MapPin, Music, Presentation, Sparkles, Ticket, Trophy } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import concertImg from "../../../public/images/categories/concert.jpg";
import conferenceImg from "../../../public/images/categories/conference.jpg";
import theatreImg from "../../../public/images/categories/theatre.jpg";
import sportImg from "../../../public/images/categories/sport.jpg";
import { Link } from "@/i18n/navigation";
import { buttonClasses } from "@/components/ui/Button";
import { eventDateBadge, formatEventTime, formatFcfa } from "@/lib/format";
import type { EventSummary } from "@/lib/types";
import { FavoriteButton } from "./FavoriteButton";

// Used when an event has no poster yet: a stock picture per category (festival reuses the music one),
// or a gradient with the category icon.
const CATEGORY_STYLE: Record<string, { icon: LucideIcon; bg: string; image?: StaticImageData }> = {
  concert: { icon: Music, bg: "from-fuchsia-700 via-purple-800 to-indigo-950", image: concertImg },
  festival: { icon: Sparkles, bg: "from-orange-500 via-pink-600 to-purple-900", image: concertImg },
  conference: { icon: Presentation, bg: "from-sky-600 via-indigo-700 to-brand-950", image: conferenceImg },
  comedy: { icon: Drama, bg: "from-rose-600 via-red-800 to-stone-950", image: theatreImg },
  theatre: { icon: Drama, bg: "from-rose-600 via-red-800 to-stone-950", image: theatreImg },
  sport: { icon: Trophy, bg: "from-emerald-600 via-teal-700 to-slate-900", image: sportImg },
};
const FALLBACK = { icon: Ticket, bg: "from-brand-500 via-brand-700 to-brand-950" };

export async function EventCard({ event }: { event: EventSummary }) {
  const locale = await getLocale();
  const t = await getTranslations("home");
  const tc = await getTranslations("categories");

  const style = CATEGORY_STYLE[event.category] ?? FALLBACK;
  const Icon = style.icon;
  const badge = eventDateBadge(event.starts_at, locale);
  const category = tc.has(event.category) ? tc(event.category) : event.category;
  const soldOut = !event.is_on_sale || event.ticket_categories?.every((c) => c.sold_out);
  const href = `/events/${event.slug}`;
  const picture = event.poster_url ?? style.image;

  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl bg-white shadow-[0_6px_24px_rgb(30_10_69/0.08)] ring-1 ring-ink-100 transition-shadow hover:shadow-[0_12px_32px_rgb(30_10_69/0.14)]">
      {/* Picture with category chip, favourite and date badge */}
      <div className="relative aspect-[2.2/1] overflow-hidden">
        <Link href={href} tabIndex={-1} aria-hidden className="absolute inset-0">
          {picture ? (
            <Image
              src={picture}
              alt=""
              fill
              placeholder={event.poster_url ? "empty" : "blur"}
              sizes="(min-width: 1024px) 25vw, (min-width: 640px) 50vw, 100vw"
              className="object-cover transition-transform duration-500 group-hover:scale-105"
            />
          ) : (
            <div className={`absolute inset-0 grid place-items-center bg-gradient-to-br ${style.bg}`}>
              <Icon className="size-14 text-white/85" strokeWidth={1.5} />
            </div>
          )}
        </Link>
        <span className="pointer-events-none absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-md bg-white px-2 py-1 text-xs font-semibold text-ink-900 shadow-sm">
          <Icon className="size-3.5 text-brand-600" aria-hidden />
          {category}
        </span>
        <div className="absolute right-2 top-2">
          <FavoriteButton eventId={event.id} />
        </div>
        <span className="pointer-events-none absolute bottom-3 right-3 flex w-11 flex-col items-center rounded-lg bg-white py-1 leading-none shadow">
          <span className="font-display text-lg font-extrabold text-ink-900">{badge.day}</span>
          <span className="mt-0.5 text-[11px] font-semibold capitalize text-ink-600">{badge.month}</span>
        </span>
      </div>

      <div className="flex flex-1 flex-col px-4 pb-4 pt-3">
        <h3 className="font-display text-base font-bold leading-snug text-ink-900">
          <Link href={href} className="hover:text-brand-700">
            {event.title}
          </Link>
        </h3>
        <div className="mt-2 flex items-center justify-between gap-3 text-xs text-ink-600">
          <span className="flex min-w-0 items-center gap-1.5">
            <MapPin className="size-4 shrink-0 text-brand-600" aria-hidden />
            <span className="truncate">{event.venue_name}</span>
          </span>
          <span className="flex shrink-0 items-center gap-1.5">
            <Clock className="size-4 text-brand-600" aria-hidden />
            {formatEventTime(event.starts_at, locale)}
          </span>
        </div>

        <div className="mt-auto flex items-center justify-between gap-2 pt-4">
          {/* Label above the price, so "3 000 FCFA" never breaks over two lines in narrow cards. */}
          <p className="min-w-0 leading-tight">
            <span className="block text-xs font-medium text-ink-500">{t("from")}</span>
            <span className="whitespace-nowrap font-display text-lg font-extrabold text-brand-600">
              {formatFcfa(event.price_from, locale)}
            </span>
          </p>
          {soldOut ? (
            <span className="rounded-lg bg-ink-100 px-3 py-2 text-xs font-semibold text-ink-500">{t("soldOut")}</span>
          ) : (
            <Link href={href} className={buttonClasses("primary", "sm", "h-9 shrink-0 px-3 text-xs")}>
              {t("buy")}
              <ArrowRight className="size-3.5" aria-hidden />
            </Link>
          )}
        </div>
      </div>
    </article>
  );
}
