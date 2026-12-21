// Look of an event without a poster: a stock picture per category (festival reuses the music one),
// or a gradient with the category icon. Shared by the event cards and the event page.
import type { StaticImageData } from "next/image";
import { Drama, Music, Presentation, Sparkles, Ticket, Trophy, type LucideIcon } from "lucide-react";
import concertImg from "../../public/images/categories/concert.jpg";
import conferenceImg from "../../public/images/categories/conference.jpg";
import theatreImg from "../../public/images/categories/theatre.jpg";
import sportImg from "../../public/images/categories/sport.jpg";

type CategoryStyle = { icon: LucideIcon; bg: string; image?: StaticImageData };

const CATEGORY_STYLE: Record<string, CategoryStyle> = {
  concert: { icon: Music, bg: "from-fuchsia-700 via-purple-800 to-indigo-950", image: concertImg },
  festival: { icon: Sparkles, bg: "from-orange-500 via-pink-600 to-purple-900", image: concertImg },
  conference: { icon: Presentation, bg: "from-sky-600 via-indigo-700 to-brand-950", image: conferenceImg },
  comedy: { icon: Drama, bg: "from-rose-600 via-red-800 to-stone-950", image: theatreImg },
  theatre: { icon: Drama, bg: "from-rose-600 via-red-800 to-stone-950", image: theatreImg },
  sport: { icon: Trophy, bg: "from-emerald-600 via-teal-700 to-slate-900", image: sportImg },
};
const FALLBACK: CategoryStyle = { icon: Ticket, bg: "from-brand-500 via-brand-700 to-brand-950" };

export function categoryStyle(category: string): CategoryStyle {
  return CATEGORY_STYLE[category] ?? FALLBACK;
}
