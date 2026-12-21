"use client";

import { useEffect, useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import {
  CalendarDays,
  ChevronDown,
  House,
  Layers,
  Mail,
  Menu,
  MessageCircle,
  Phone,
  Tag,
  Ticket,
  Users,
  X,
  type LucideIcon,
} from "lucide-react";
import { Link, usePathname } from "@/i18n/navigation";
import { homeForRole, useAuth } from "@/lib/auth";
import { cn } from "@/lib/cn";
import { site } from "@/lib/site";
import { ButtonLink } from "@/components/ui/Button";
import { SocialLinks } from "@/components/SocialLinks";
import { LanguageSwitcher } from "./LanguageSwitcher";
import { Logo } from "./Logo";

type NavLink = { href: string; label: string };
type NavItem = NavLink & {
  match?: string;
  icon: LucideIcon;
  children?: NavLink[];
};

const CATEGORIES = [
  "concert",
  "conference",
  "comedy",
  "sport",
  "festival",
  "theatre",
] as const;

function useNav(): NavItem[] {
  const t = useTranslations("nav");
  const tc = useTranslations("categories");

  // Pricing and Solutions point to sections of the Organizers page (section 13: screens 07 and 08 merged into 06).
  return [
    { href: "/", icon: House, label: t("home") },
    {
      href: "/events",
      icon: CalendarDays,
      label: t("events"),
      match: "/events",
      children: [
        { href: "/events", label: t("allEvents") },
        { href: "/events?date=week", label: t("thisWeek") },
        ...CATEGORIES.map((c) => ({
          href: `/events?category=${c}`,
          label: tc(c),
        })),
      ],
    },
    {
      href: "/organizers",
      icon: Users,
      label: t("organizers"),
      match: "/organizers",
      children: [
        { href: "/organizers", label: t("forOrganizers") },
        { href: "/auth/register?type=organizer", label: t("startSelling") },
        { href: "/auth/login", label: t("organizerLogin") },
      ],
    },
    {
      href: "/organizers#solutions",
      icon: Layers,
      label: t("solutions"),
      children: [
        { href: "/organizers#events", label: t("eventManagement") },
        { href: "/organizers#box-office", label: t("boxOffice") },
        { href: "/organizers#access-control", label: t("accessControl") },
        { href: "/organizers#reports", label: t("salesReports") },
      ],
    },
    { href: "/organizers#pricing", icon: Tag, label: t("pricing") },
    {
      href: "/contact",
      icon: MessageCircle,
      label: t("contact"),
      match: "/contact",
    },
  ];
}

/** "?query#hash" of the current URL, kept up to date (Link clicks to a #section do not fire hashchange). */
function useUrlExtras() {
  const pathname = usePathname();
  const [extras, setExtras] = useState("");
  useEffect(() => {
    const read = () => setExtras(window.location.search + window.location.hash);
    read();
    const onClick = () => setTimeout(read, 0);
    window.addEventListener("hashchange", read);
    window.addEventListener("popstate", read);
    document.addEventListener("click", onClick);
    return () => {
      window.removeEventListener("hashchange", read);
      window.removeEventListener("popstate", read);
      document.removeEventListener("click", onClick);
    };
  }, [pathname]);
  return extras;
}

type IsCurrent = (href: string) => boolean;

function DesktopItem({
  item,
  active,
  isCurrent,
}: {
  item: NavItem;
  active: boolean;
  isCurrent: IsCurrent;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLLIElement>(null);
  const pathname = usePathname();

  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    const close = (e: MouseEvent) =>
      !ref.current?.contains(e.target as Node) && setOpen(false);
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);

  // A short delay before closing, so moving the mouse from the label to the menu does not flicker.
  const show = () => {
    if (closeTimer.current) clearTimeout(closeTimer.current);
    setOpen(true);
  };
  const hide = () => {
    closeTimer.current = setTimeout(() => setOpen(false), 150);
  };

  const linkClass = cn(
    "relative flex h-[72px] items-center gap-1 text-[15px] font-semibold transition-colors",
    active ? "text-brand-700" : "text-ink-900 hover:text-brand-700",
  );
  // Sits a little above the header's bottom edge, not glued to the section below.
  const underline = active && (
    <span className="absolute inset-x-0 bottom-3 h-[3px] rounded-full bg-brand-600" />
  );

  if (!item.children) {
    return (
      <li>
        <Link
          href={item.href}
          className={linkClass}
          aria-current={active ? "page" : undefined}
        >
          {item.label}
          {underline}
        </Link>
      </li>
    );
  }

  return (
    <li ref={ref} className="relative" onMouseEnter={show} onMouseLeave={hide}>
      <button
        type="button"
        className={linkClass}
        aria-expanded={open}
        aria-haspopup="menu"
        onClick={() => setOpen((o) => !o)}
        onKeyDown={(e) => e.key === "Escape" && setOpen(false)}
      >
        {item.label}
        <ChevronDown
          className={cn("size-4 transition-transform", open && "rotate-180")}
          aria-hidden
        />
        {underline}
      </button>
      <div
        className={cn(
          "absolute left-1/2 top-full z-50 -translate-x-1/2 pt-1 transition-all duration-200 ease-out",
          open
            ? "visible translate-y-0 opacity-100"
            : "invisible -translate-y-2 opacity-0",
        )}
      >
        <ul
          role="menu"
          className="min-w-56 rounded-xl border border-ink-100 bg-white p-2 shadow-[0_16px_40px_rgb(30_10_69/0.14)]"
        >
          {item.children.map((c) => (
            <li key={c.href} role="none">
              <Link
                role="menuitem"
                href={c.href}
                aria-current={isCurrent(c.href) ? "page" : undefined}
                className={cn(
                  "block rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                  isCurrent(c.href)
                    ? "bg-brand-50 text-brand-700"
                    : "text-ink-700 hover:bg-brand-50 hover:text-brand-700",
                )}
              >
                {c.label}
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </li>
  );
}

function MobileItem({
  item,
  active,
  index,
  visible,
  isCurrent,
}: {
  item: NavItem;
  active: boolean;
  index: number;
  visible: boolean;
  isCurrent: IsCurrent;
}) {
  // Sub-menus always start closed; they close again when the drawer closes.
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!visible) setOpen(false);
  }, [visible]);
  const Icon = item.icon;
  const base = cn(
    "group flex w-full items-center gap-3 rounded-xl px-2.5 py-[clamp(4px,calc((100dvh_-_600px)/30),9px)] text-[15px] font-semibold transition-colors",
    active ? "bg-brand-50 text-brand-700" : "text-ink-800 hover:bg-ink-50",
  );
  const icon = (
    <span
      className={cn(
        "grid size-7 shrink-0 place-items-center rounded-lg transition-colors",
        active
          ? "bg-brand-600 text-white"
          : "bg-brand-50 text-brand-600 group-hover:bg-brand-100",
      )}
    >
      <Icon className="size-4" aria-hidden />
    </span>
  );
  // Items slide in one after another when the drawer opens.
  const style = { transitionDelay: visible ? `${80 + index * 40}ms` : "0ms" };
  const enter = cn(
    "transition-all duration-300 ease-out",
    visible ? "translate-x-0 opacity-100" : "translate-x-6 opacity-0",
  );

  if (!item.children) {
    return (
      <div className={enter} style={style}>
        <Link
          href={item.href}
          className={base}
          aria-current={active ? "page" : undefined}
        >
          {icon}
          {item.label}
        </Link>
      </div>
    );
  }
  return (
    <div className={enter} style={style}>
      <button
        type="button"
        className={base}
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
      >
        {icon}
        <span className="flex-1 text-left">{item.label}</span>
        <ChevronDown
          className={cn(
            "size-4 text-ink-400 transition-transform duration-300",
            open && "rotate-180 text-brand-600",
          )}
          aria-hidden
        />
      </button>
      <div
        className={cn(
          "grid transition-[grid-template-rows] duration-300 ease-out",
          open ? "grid-rows-[1fr]" : "grid-rows-[0fr]",
        )}
      >
        <div className="overflow-hidden">
          <div className="mx-1 mb-1 mt-1.5 rounded-xl bg-brand-50/70 p-1.5 ring-1 ring-brand-100/70">
            {item.children.map((c) => {
              const on = isCurrent(c.href);
              return (
                <Link
                  key={c.href}
                  href={c.href}
                  tabIndex={open ? 0 : -1}
                  aria-current={on ? "page" : undefined}
                  className={cn(
                    "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition-colors",
                    on
                      ? "bg-white font-semibold text-brand-700 shadow-sm"
                      : "font-medium text-ink-700 hover:bg-white/70 hover:text-brand-700",
                  )}
                >
                  <span
                    className={cn(
                      "size-1.5 shrink-0 rounded-full",
                      on ? "bg-brand-600" : "bg-brand-300",
                    )}
                    aria-hidden
                  />
                  {c.label}
                </Link>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

export function Header() {
  const t = useTranslations("nav");
  const th = useTranslations("header");
  const pathname = usePathname();
  const locale = useLocale();
  const nav = useNav();
  const { user } = useAuth();
  const [open, setOpen] = useState(false);

  useEffect(() => setOpen(false), [pathname]);

  // While the drawer is open: no page scroll behind it, and Escape closes it.
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  // "Event Ticketing Platform" fits next to the logo from 1440px in English. The French menu is too long for it.
  const taglineFrom = locale === "en" ? "min-[1440px]:block" : "";

  // Highlight the page that is open. Links like /organizers#pricing count only with their own #section.
  const extras = useUrlExtras();
  const isCurrent: IsCurrent = (href) => {
    const cut = href.search(/[?#]/);
    const path = cut === -1 ? href : href.slice(0, cut);
    const rest = cut === -1 ? "" : href.slice(cut);
    return path === pathname && rest === extras;
  };
  const sectionActive = (item: NavItem) =>
    [item.href, ...(item.children ?? []).map((c) => c.href)].some(
      (h) => h.includes("#") && isCurrent(h),
    );
  const isActive = (item: NavItem): boolean => {
    if (item.href === "/") return pathname === "/";
    if (item.href.includes("#")) return sectionActive(item);
    if (!item.match || !pathname.startsWith(item.match)) return false;
    // /organizers#pricing belongs to "Pricing", not "Organizers".
    return !nav.some(
      (o) => o !== item && o.href.includes("#") && sectionActive(o),
    );
  };
  const createHref =
    user?.role === "organizer"
      ? "/organizer/events/new"
      : "/auth/register?type=organizer";
  const accountHref = user ? homeForRole(user.role) : "/auth/login";
  const accountLabel = user ? t("dashboard") : t("login");

  return (
    <header className="sticky top-0 z-40">
      {/* ---- Top bar ---- */}
      <div className="bg-brand-900 text-[13px] text-white">
        <div className="container-page flex h-9 items-center justify-between gap-6 max-md:justify-center">
          <p className="flex min-w-0 items-center gap-2.5">
            <Ticket
              className="size-4 shrink-0 -rotate-12 text-brand-300"
              aria-hidden
            />
            {/* Phones get a short line that fits; the full sentence from 640px. */}
            <span className="truncate sm:hidden">{th("taglineShort")}</span>
            <span className="hidden truncate sm:inline">{th("tagline")}</span>
          </p>
          <div className="hidden shrink-0 items-center gap-6 md:flex">
            <a
              href={`tel:${site.phone.replace(/\s/g, "")}`}
              className="flex items-center gap-2 hover:text-brand-200"
            >
              <Phone className="size-3.5" aria-hidden />
              {site.phone}
            </a>
            <a
              href={`mailto:${site.email}`}
              className="flex items-center gap-2 hover:text-brand-200"
            >
              <Mail className="size-3.5" aria-hidden />
              {site.email}
            </a>
            <SocialLinks className="hidden gap-3.5 lg:flex" />
          </div>
        </div>
      </div>

      {/* ---- Main bar ---- */}
      <div className="border-b border-ink-100 bg-white shadow-[0_1px_8px_rgb(30_10_69/0.04)]">
        <div className="container-page flex h-16 items-center gap-6 lg:h-[72px]">
          <div className="flex shrink-0 items-center gap-4">
            <Logo />
            <span
              className={cn("hidden h-7 w-px bg-ink-200", taglineFrom)}
              aria-hidden
            />
            <span
              className={cn(
                "hidden whitespace-nowrap text-[13px] text-ink-600",
                taglineFrom,
              )}
            >
              {th("platform")}
            </span>
          </div>

          <nav className="mx-auto hidden min-[1360px]:block" aria-label="Main">
            <ul className="flex items-center gap-[clamp(14px,1.5vw,28px)]">
              {nav.map((item) => (
                <DesktopItem
                  key={item.label}
                  item={item}
                  active={isActive(item)}
                  isCurrent={isCurrent}
                />
              ))}
            </ul>
          </nav>

          <div className="ml-auto flex shrink-0 items-center gap-3 min-[1360px]:ml-0">
            <div className="hidden sm:block">
              <LanguageSwitcher />
            </div>
            <ButtonLink
              href={accountHref}
              variant="outline"
              className="h-10 px-5 max-sm:hidden"
            >
              {accountLabel}
            </ButtonLink>
            <ButtonLink href={createHref} className="h-10 px-6 max-md:hidden">
              {th("createEvent")}
            </ButtonLink>
            <button
              type="button"
              className="grid size-10 place-items-center rounded-lg text-ink-800 hover:bg-ink-100 min-[1360px]:hidden"
              onClick={() => setOpen(true)}
              aria-expanded={open}
              aria-controls="mobile-drawer"
              aria-label={th("menu")}
            >
              <Menu className="size-6" />
            </button>
          </div>
        </div>
      </div>

      {/* ---- Mobile drawer: slides in from the right ---- */}
      <div
        className={cn(
          "fixed inset-0 z-50 min-[1360px]:hidden",
          !open && "pointer-events-none",
        )}
        aria-hidden={!open}
      >
        <div
          className={cn(
            "absolute inset-0 bg-brand-950/50 backdrop-blur-sm transition-opacity duration-300",
            open ? "opacity-100" : "opacity-0",
          )}
          onClick={() => setOpen(false)}
        />
        <aside
          id="mobile-drawer"
          role="dialog"
          aria-modal="true"
          aria-label={th("menu")}
          inert={!open}
          className={cn(
            "absolute inset-y-0 right-0 flex h-[100dvh] w-[min(88vw,380px)] flex-col overflow-hidden bg-white shadow-[-20px_0_60px_rgb(30_10_69/0.3)] sm:rounded-l-3xl transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]",
            open ? "translate-x-0" : "translate-x-full",
          )}
        >
          {/* Drawer head (compact, so everything fits on one phone screen without scrolling) */}
          <div className="relative overflow-hidden bg-brand-gradient px-5 py-3.5 text-white">
            <div
              className="absolute -right-10 -top-12 size-36 rounded-full bg-white/10"
              aria-hidden
            />
            <div className="relative flex items-center justify-between">
              <Logo light />
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label={th("close")}
                className="grid size-9 place-items-center rounded-full bg-white/15 text-white transition hover:rotate-90 hover:bg-white/25"
              >
                <X className="size-5" />
              </button>
            </div>
          </div>

          {/* Links (scrolls only if a sub-menu makes it too long) */}
          <nav
            className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto overscroll-contain px-3 py-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
            aria-label="Mobile"
          >
            {/* Links on top, language + contact at the bottom: the screen is filled without an empty block. */}
            <div className="flex flex-col gap-0.5">
              {nav.map((item, i) => (
                <MobileItem
                  key={item.label}
                  item={item}
                  active={isActive(item)}
                  index={i}
                  visible={open}
                  isCurrent={isCurrent}
                />
              ))}
            </div>

            <div className="mt-auto">
              <div className="mx-1 border-t border-ink-100 pt-2.5">
                <LanguageSwitcher variant="segmented" />
              </div>

              {/* Phone, email and social links as one row of round icons */}
              <div className="mx-1 mt-2.5 flex flex-wrap items-center gap-2">
                <a
                  href={`tel:${site.phone.replace(/\s/g, "")}`}
                  aria-label={site.phone}
                  className="grid size-9 place-items-center rounded-full bg-brand-50 text-brand-700 transition hover:bg-brand-100"
                >
                  <Phone className="size-4" aria-hidden />
                </a>
                <a
                  href={`mailto:${site.email}`}
                  aria-label={site.email}
                  className="grid size-9 place-items-center rounded-full bg-brand-50 text-brand-700 transition hover:bg-brand-100"
                >
                  <Mail className="size-4" aria-hidden />
                </a>
                <span className="mx-1 h-5 w-px bg-ink-200" aria-hidden />
                <SocialLinks className="gap-3 text-brand-700" />
              </div>
            </div>
          </nav>

          {/* Actions, side by side */}
          <div className="grid grid-cols-2 gap-2.5 border-t border-ink-100 bg-ink-50/60 p-3.5">
            <ButtonLink
              href={accountHref}
              variant="outline"
              className="h-11 w-full whitespace-nowrap bg-white px-2 text-[13px]"
            >
              {accountLabel}
            </ButtonLink>
            <ButtonLink
              href={createHref}
              className="h-11 w-full whitespace-nowrap px-2 text-[13px]"
            >
              {th("createEvent")}
            </ButtonLink>
          </div>
        </aside>
      </div>
    </header>
  );
}
