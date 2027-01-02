"use client";

// Screen 19: in-app notifications by kind, with the e-mail preferences beside them.
// Mock 19 also shows SMS and "account & security" switches: no SMS provider yet and security notices
// are always sent, so they are left out.
import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import { useLocale, useTranslations } from "next-intl";
import {
  Bell,
  BellRing,
  CalendarDays,
  Check,
  CheckCheck,
  Loader2,
  Megaphone,
  MoreHorizontal,
  ShieldCheck,
  Ticket,
  Trash2,
  TrendingUp,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import { Link } from "@/i18n/navigation";
import { buttonClasses } from "@/components/ui/Button";
import { NotificationsCard, type ProfileData } from "@/components/account/Profile";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { cn } from "@/lib/cn";
import heroImage from "../../../public/images/event-hero-concert.jpg";

type Kind = "all" | "booking" | "event" | "promo" | "system" | "sales" | "payout";
type Item = { id: string; kind: Exclude<Kind, "all">; title: string; body: string; url: string | null; read: boolean; created_at: string };
type Page = { data: Item[]; meta: { current_page: number; last_page: number; total: number; counts: Record<Kind, number>; unread: number } };

const ICON: Record<Kind, LucideIcon> = { all: Bell, booking: Ticket, event: CalendarDays, promo: Megaphone, system: ShieldCheck, sales: TrendingUp, payout: Wallet };
const BUYER_KINDS: Kind[] = ["all", "booking", "event", "promo", "system"];
/** Organizers: sales alerts and payout decisions first. */
export const ORGANIZER_KINDS: Kind[] = ["all", "sales", "payout", "event", "system"];

function timeAgo(iso: string, locale: string, justNow: string) {
  const s = Math.round((Date.now() - new Date(iso).getTime()) / 1000);
  if (s < 60) return justNow;
  const rtf = new Intl.RelativeTimeFormat(locale, { numeric: "auto" });
  if (s < 3600) return rtf.format(-Math.floor(s / 60), "minute");
  if (s < 86400) return rtf.format(-Math.floor(s / 3600), "hour");
  if (s < 86400 * 7) return rtf.format(-Math.floor(s / 86400), "day");
  return new Intl.DateTimeFormat(locale, { day: "numeric", month: "short", year: "numeric", timeZone: "Africa/Niamey" }).format(new Date(iso));
}

export function Notifications({ kinds = BUYER_KINDS, organizer = false }: { kinds?: Kind[]; organizer?: boolean }) {
  const t = useTranslations("account.notifications");
  const locale = useLocale();
  const { refresh } = useAuth();
  const [kind, setKind] = useState<Kind>("all");
  const [page, setPage] = useState(1);
  const [data, setData] = useState<Page | null>(null);
  const [error, setError] = useState(false);
  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState<ProfileData | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(false);
    try {
      setData(await api<Page>(`/me/notifications?kind=${kind}&page=${page}`, { locale }));
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  }, [kind, page, locale]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    api<{ data: ProfileData }>("/me/profile", { locale }).then((r) => setProfile(r.data)).catch(() => {});
  }, [locale]);

  async function markRead(id: string) {
    setData((d) => d && { ...d, data: d.data.map((n) => (n.id === id ? { ...n, read: true } : n)), meta: { ...d.meta, unread: Math.max(0, d.meta.unread - 1) } });
    await api(`/me/notifications/${id}/read`, { method: "POST", locale }).catch(() => {});
    refresh();
  }

  async function markAll() {
    setData((d) => d && { ...d, data: d.data.map((n) => ({ ...n, read: true })), meta: { ...d.meta, unread: 0 } });
    await api("/me/notifications/read-all", { method: "POST", locale }).catch(() => {});
    refresh();
  }

  async function remove(id: string) {
    await api(`/me/notifications/${id}`, { method: "DELETE", locale }).catch(() => {});
    await load();
    refresh();
  }

  return (
    <div className="space-y-6">
      <section className="relative isolate overflow-hidden rounded-2xl bg-brand-950 px-6 py-8 sm:px-8 sm:py-10">
        <Image src={heroImage} alt="" priority placeholder="blur" fill sizes="(min-width: 1024px) 900px, 100vw" className="-z-10 object-cover object-[70%_center]" />
        <div className="absolute inset-0 -z-10 bg-gradient-to-r from-brand-950 from-25% via-brand-950/75 to-brand-950/20" aria-hidden />
        <h1 className="font-display text-3xl font-extrabold tracking-tight text-white sm:text-4xl">{t("title")}</h1>
        <p className="mt-2 max-w-lg text-brand-100">{t(organizer ? "subOrganizer" : "sub")}</p>
      </section>

      <div role="tablist" className="flex gap-1 overflow-x-auto rounded-2xl border border-ink-100 bg-white p-1.5 shadow-sm">
        {kinds.map((key) => { const Icon = ICON[key]; return (
          <button
            key={key}
            type="button"
            role="tab"
            aria-selected={kind === key}
            onClick={() => { setKind(key); setPage(1); }}
            className={cn(
              "flex h-11 flex-1 shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-xl px-3 text-sm font-semibold transition-colors",
              kind === key ? "bg-brand-600 text-white shadow-sm" : "text-ink-700 hover:bg-brand-50 hover:text-brand-700",
            )}
          >
            <Icon className="size-[18px]" aria-hidden />
            {t(`kinds.${key}`)}
            {data && (
              <span className={cn("rounded-full px-1.5 text-xs tabular-nums", kind === key ? "bg-white/20" : "bg-ink-100 text-ink-600")}>{data.meta.counts[key]}</span>
            )}
          </button>
        ); })}
      </div>

      <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <section className="rounded-2xl border border-ink-100 bg-white p-4 shadow-sm sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-ink-100 pb-4">
            <h2 className="flex items-center gap-2 text-lg font-bold text-ink-900">
              <BellRing className="size-5 text-brand-600" aria-hidden />
              {t("list")}
            </h2>
            {data && data.meta.unread > 0 && (
              <button type="button" onClick={markAll} className="flex items-center gap-1.5 text-sm font-semibold text-brand-700 hover:text-brand-800">
                <CheckCheck className="size-4" aria-hidden />
                {t("markAll")}
              </button>
            )}
          </div>

          {loading && !data ? (
            <div className="flex justify-center p-10">
              <Loader2 className="size-6 animate-spin text-brand-500" aria-hidden />
            </div>
          ) : error ? (
            <div className="p-8 text-center">
              <p className="text-ink-700">{t("error")}</p>
              <button type="button" onClick={load} className={buttonClasses("outline", "sm", "mt-4")}>{t("retry")}</button>
            </div>
          ) : data && data.data.length === 0 ? (
            <div className="px-4 py-12 text-center">
              <Bell className="mx-auto size-10 text-brand-300" aria-hidden />
              <p className="mt-3 font-semibold text-ink-800">{t(`empty.${kind}`)}</p>
              <p className="mx-auto mt-1 max-w-sm text-sm text-ink-500">{t(organizer ? "emptyHintOrganizer" : "emptyHint")}</p>
            </div>
          ) : (
            <ul className={cn("mt-3 space-y-2 transition-opacity", loading && "opacity-60")}>
              {data?.data.map((n) => (
                <Row key={n.id} item={n} locale={locale} onRead={() => markRead(n.id)} onRemove={() => remove(n.id)} />
              ))}
            </ul>
          )}

          {data && data.meta.last_page > 1 && (
            <nav className="mt-4 flex items-center justify-between gap-3 border-t border-ink-100 pt-4 text-sm" aria-label="Pagination">
              <button type="button" disabled={page <= 1} onClick={() => setPage((p) => p - 1)} className={buttonClasses("outline", "sm")}>{t("prev")}</button>
              <span className="text-ink-600">{t("page", { page: data.meta.current_page, last: data.meta.last_page })}</span>
              <button type="button" disabled={page >= data.meta.last_page} onClick={() => setPage((p) => p + 1)} className={buttonClasses("outline", "sm")}>{t("next")}</button>
            </nav>
          )}
        </section>

        {profile ? (
          <NotificationsCard data={profile} onSaved={setProfile} />
        ) : (
          <div className="flex justify-center rounded-2xl border border-ink-100 bg-white p-10 shadow-sm">
            <Loader2 className="size-5 animate-spin text-brand-400" aria-hidden />
          </div>
        )}
      </div>
    </div>
  );
}

function Row({ item: n, locale, onRead, onRemove }: { item: Item; locale: string; onRead: () => void; onRemove: () => void }) {
  const t = useTranslations("account.notifications");
  const [menu, setMenu] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const Icon = ICON[n.kind] ?? Bell;

  useEffect(() => {
    if (!menu) return;
    const close = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setMenu(false);
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [menu]);

  const content = (
    <>
      <p className="flex flex-wrap items-baseline justify-between gap-x-3">
        <span className={cn("font-bold", n.read ? "text-ink-800" : "text-ink-900")}>{n.title}</span>
        <span className="text-xs text-ink-500">{timeAgo(n.created_at, locale, t("justNow"))}</span>
      </p>
      <p className="mt-0.5 text-sm text-ink-600">{n.body}</p>
    </>
  );

  return (
    <li className={cn("relative flex items-start gap-3 rounded-xl border p-3 sm:p-4", n.read ? "border-ink-100 bg-white" : "border-brand-100 bg-brand-50/60")}>
      <span className={cn("mt-4 size-2 shrink-0 rounded-full", n.read ? "bg-transparent" : "bg-brand-600")} aria-label={n.read ? undefined : t("unread")} />
      <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-white text-brand-600 shadow-sm ring-1 ring-brand-100">
        <Icon className="size-5" aria-hidden />
      </span>
      <div className="min-w-0 flex-1">
        {n.url ? (
          <Link href={n.url} onClick={() => !n.read && onRead()} className="block hover:opacity-90">{content}</Link>
        ) : (
          content
        )}
      </div>
      <div ref={ref} className="relative">
        <button type="button" onClick={() => setMenu((m) => !m)} aria-label={t("actions")} aria-expanded={menu} className="rounded-lg p-1.5 text-ink-500 hover:bg-ink-100 hover:text-ink-800">
          <MoreHorizontal className="size-5" aria-hidden />
        </button>
        {menu && (
          <div role="menu" className="absolute right-0 top-full z-20 mt-1 w-52 rounded-xl border border-ink-100 bg-white p-1.5 shadow-lg">
            {!n.read && (
              <button role="menuitem" type="button" onClick={() => { setMenu(false); onRead(); }} className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm text-ink-700 hover:bg-brand-50">
                <Check className="size-4" aria-hidden />
                {t("markRead")}
              </button>
            )}
            <button role="menuitem" type="button" onClick={() => { setMenu(false); onRemove(); }} className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm text-red-600 hover:bg-red-50">
              <Trash2 className="size-4" aria-hidden />
              {t("remove")}
            </button>
          </div>
        )}
      </div>
    </li>
  );
}
