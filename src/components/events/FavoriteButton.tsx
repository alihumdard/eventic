"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { Heart } from "lucide-react";
import { cn } from "@/lib/cn";

const KEY = "eventic_favorites";

function read(): number[] {
  try {
    return JSON.parse(window.localStorage.getItem(KEY) ?? "[]");
  } catch {
    return [];
  }
}

/** Heart on event cards. Favourites are kept in this browser for now (no favourites API in the spec yet). */
export function FavoriteButton({ eventId }: { eventId: number }) {
  const t = useTranslations("home.favorite");
  const [on, setOn] = useState(false);

  useEffect(() => setOn(read().includes(eventId)), [eventId]);

  function toggle(e: React.MouseEvent) {
    e.preventDefault();
    const ids = read().filter((id) => id !== eventId);
    if (!on) ids.push(eventId);
    window.localStorage.setItem(KEY, JSON.stringify(ids));
    setOn(!on);
  }

  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={on}
      aria-label={on ? t("remove") : t("add")}
      className="grid size-9 place-items-center rounded-full text-white transition hover:scale-110 hover:bg-black/20"
    >
      <Heart className={cn("size-6 drop-shadow", on && "fill-white")} strokeWidth={2} />
    </button>
  );
}
