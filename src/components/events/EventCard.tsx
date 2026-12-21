import Image from "next/image";
import { getLocale, getTranslations } from "next-intl/server";
import { ArrowRight, Clock, Drama, MapPin, Music, Presentation, Sparkles, Ticket, Trophy } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import type { StaticImageData } from "next/image";
import concertImg from "../../../public/images/categories/concert.jpg";
import conferenceImg from "../../../public/images/categories/conference.jpg";
import theatreImg from "../../../public/images/categories/theatre.jpg";
import sportImg from "../../../public/images/categories/sport.jpg";
import { Link } from "@/i18n/navigation";
import { buttonClasses } from "@/components/ui/Button";
import { eventDateBadge, formatEventTime, formatFcfa } from "@/lib/format";
import type { EventSummary } from "@/lib/types";

// Used when an event has no poster yet: a stock picture per category (festival reuses the music one),
// or a gradient with the category icon.
const CATEGORY_STYLE: Record<string, { icon: LucideIcon; bg: string; image?: StaticImageData }> = {
  concert: { icon: Music, bg: "from-fuchsia-700 via-purple-800 to-indigo-950", image: concertImg },
  festival: { icon: Sparkles, bg: "from-orange-500 via-pink-600 to-purple-900", image: concertImg },
  conference: { icon: Presentation, bg: "from-sky-600 via-indigo-700 to-brand-950", image: conferenceImg },
  sport: { icon: Trophy, bg: "from-emerald-600 via-teal-700 to-slate-900", image: sportImg },
  theatre: { icon: Drama, bg: "from-rose-600 via-red-800 to-stone-950", image: theatreImg },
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

  return (
    <article className="group flex flex-col overflow-hidden rounded-card border border-ink-100 bg-white shadow-card transition-shadow hover:shadow-lg">
      <Link href={`/events/${event.slug}`} className="relative block aspect-[16/9] overflow-hidden" tabIndex={-1}>
        {event.poster_url || style.image ? (
          <Image
            src={event.poster_url ?? style.image!}
            placeholder={event.poster_url ? "empty" : "blur"}
            alt=""
            fill
            sizes="(min-width: 1024px) 25vw, (min-width: 640px) 50vw, 100vw"
            className="object-cover transition-transform duration-500 group-hover:scale-105"
          />
        ) : (
          <div className={`absolute inset-0 grid place-items-center bg-gradient-to-br ${style.bg}`}>
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_20%,rgba(255,255,255,0.25),transparent_55%)]" />
            <Icon className="relative size-16 text-white/85 drop-shadow-lg transition-transform duration-500 group-hover:scale-110" strokeWidth={1.5} aria-hidden />
          </div>
        )}
        <span className="absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-md bg-brand-950/80 px-2 py-1 text-xs font-semibold text-white backdrop-blur">
          <Icon className="size-3.5" aria-hidden />
          {category}
        </span>
        <span className="absolute bottom-3 right-3 flex w-12 flex-col items-center rounded-lg bg-white py-1 leading-none shadow">
          <span className="font-display text-lg font-extrabold text-ink-900">{badge.day}</span>
          <span className="mt-0.5 text-[11px] font-medium capitalize text-ink-500">{badge.month}</span>
        </span>
      </Link>

      <div className="flex flex-1 flex-col p-4">
        <h3 className="font-display text-base font-bold leading-snug text-ink-900">
          <Link href={`/events/${event.slug}`} className="hover:text-brand-700">
            {event.title}
          </Link>
        </h3>
        <div className="mt-2 flex items-center justify-between gap-3 text-xs text-ink-500">
          <span className="flex min-w-0 items-center gap-1.5">
            <MapPin className="size-3.5 shrink-0 text-brand-600" aria-hidden />
            <span className="truncate">{event.venue_name}</span>
          </span>
          <span className="flex shrink-0 items-center gap-1.5">
            <Clock className="size-3.5 text-brand-600" aria-hidden />
            {formatEventTime(event.starts_at, locale)}
          </span>
        </div>

        <div className="mt-auto flex items-end justify-between gap-3 pt-4">
          <p className="text-sm text-ink-700">
            <span className="block text-xs text-ink-500">{t("from")}</span>
            <span className="font-display text-lg font-extrabold text-brand-700">{formatFcfa(event.price_from, locale)}</span>
          </p>
          {soldOut ? (
            <span className="rounded-lg bg-ink-100 px-3 py-2 text-xs font-semibold text-ink-500">{t("soldOut")}</span>
          ) : (
            <Link href={`/events/${event.slug}`} className={buttonClasses("primary", "sm", "h-9 px-3 text-xs")}>
              {t("buy")}
              <ArrowRight className="size-3.5" aria-hidden />
            </Link>
          )}
        </div>
      </div>
    </article>
  );
}
