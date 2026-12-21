import { getTranslations } from "next-intl/server";
import { Clapperboard, Ellipsis, Laugh, LayoutGrid, MicVocal, Music, PartyPopper, Volleyball, type LucideIcon } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import { EVENT_CATEGORIES, filtersToQuery, type EventFilters } from "@/lib/event-filters";

const ICONS: Record<string, LucideIcon> = {
  concert: Music,
  conference: MicVocal,
  comedy: Laugh,
  sport: Volleyball,
  theatre: Clapperboard,
  festival: PartyPopper,
  other: Ellipsis,
};

/** Category tiles under the search bar. A tile shows that one category; "All" clears the category filter. */
export async function CategoryChips({ filters }: { filters: EventFilters }) {
  const t = await getTranslations("events");
  const only = filters.categories.length === 1 ? filters.categories[0] : null;

  const tiles = [
    { key: "all", icon: LayoutGrid, href: filtersToQuery({ ...filters, categories: [], page: 1 }), active: filters.categories.length === 0 },
    ...EVENT_CATEGORIES.map((c) => ({
      key: c,
      icon: ICONS[c],
      href: filtersToQuery({ ...filters, categories: only === c ? [] : [c], page: 1 }),
      active: only === c,
    })),
  ];

  return (
    <nav aria-label={t("type")} className="-mx-4 overflow-x-auto px-4 py-1 [scrollbar-width:none] sm:mx-0 sm:px-0 [&::-webkit-scrollbar]:hidden">
      <ul className="flex w-max gap-3 pr-4 sm:pr-0 lg:grid lg:w-auto lg:grid-cols-8">
        {tiles.map(({ key, icon: Icon, href, active }) => (
          <li key={key} className="shrink-0">
            <Link
              href={href ? `/events?${href}` : "/events"}
              scroll={false}
              aria-current={active ? "true" : undefined}
              className={cn(
                "flex h-[76px] min-w-[96px] flex-col items-center justify-center gap-1.5 rounded-2xl border px-3 text-sm font-semibold outline-none transition-colors focus-visible:ring-2 focus-visible:ring-brand-400 focus-visible:ring-offset-2",
                active
                  ? "border-brand-600 bg-gradient-to-br from-brand-600 to-fuchsia-600 text-white"
                  : "border-ink-200 bg-white text-ink-700 hover:border-brand-400 hover:bg-brand-50/50 hover:text-brand-700",
              )}
            >
              <Icon className={cn("size-6", active ? "text-white" : "text-brand-600")} strokeWidth={1.8} aria-hidden />
              <span className="whitespace-nowrap">{t(`tiles.${key}`)}</span>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
