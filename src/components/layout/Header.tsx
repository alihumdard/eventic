"use client";

import { useEffect, useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { ChevronDown, Mail, Menu, Phone, Ticket, X } from "lucide-react";
import { Link, usePathname } from "@/i18n/navigation";
import { homeForRole, useAuth } from "@/lib/auth";
import { cn } from "@/lib/cn";
import { site } from "@/lib/site";
import { ButtonLink } from "@/components/ui/Button";
import { SocialLinks } from "@/components/SocialLinks";
import { LanguageSwitcher } from "./LanguageSwitcher";
import { Logo } from "./Logo";

type NavLink = { href: string; label: string };
type NavItem = NavLink & { match?: string; children?: NavLink[] };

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
    { href: "/", label: t("home") },
    {
      href: "/events",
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
      label: t("solutions"),
      children: [
        { href: "/organizers#events", label: t("eventManagement") },
        { href: "/organizers#box-office", label: t("boxOffice") },
        { href: "/organizers#access-control", label: t("accessControl") },
        { href: "/organizers#reports", label: t("salesReports") },
      ],
    },
    { href: "/organizers#pricing", label: t("pricing") },
    { href: "/contact", label: t("contact"), match: "/contact" },
  ];
}

function DesktopItem({ item, active }: { item: NavItem; active: boolean }) {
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
        <Link href={item.href} className={linkClass}>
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
                className="block rounded-lg px-3 py-2 text-sm font-medium text-ink-700 hover:bg-brand-50 hover:text-brand-700"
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

function MobileItem({ item, active }: { item: NavItem; active: boolean }) {
  const [open, setOpen] = useState(false);
  const base = cn(
    "flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-sm font-semibold",
    active ? "bg-brand-50 text-brand-700" : "text-ink-800 hover:bg-ink-50",
  );

  if (!item.children) {
    return (
      <Link href={item.href} className={base}>
        {item.label}
      </Link>
    );
  }
  return (
    <div>
      <button
        type="button"
        className={base}
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
      >
        {item.label}
        <ChevronDown
          className={cn("size-4 transition-transform", open && "rotate-180")}
          aria-hidden
        />
      </button>
      <div
        className={cn(
          "grid transition-[grid-template-rows] duration-300 ease-out",
          open ? "grid-rows-[1fr]" : "grid-rows-[0fr]",
        )}
      >
        <div className="ml-3 overflow-hidden border-l border-brand-100 pl-3">
          {item.children.map((c) => (
            <Link
              key={c.href}
              href={c.href}
              tabIndex={open ? 0 : -1}
              className="block rounded-lg px-3 py-2 text-sm text-ink-600 hover:bg-ink-50 hover:text-brand-700"
            >
              {c.label}
            </Link>
          ))}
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

  // "Event Ticketing Platform" fits next to the logo from 1440px in English. The French menu is too long for it.
  const taglineFrom = locale === "en" ? "min-[1440px]:block" : "";

  const isActive = (item: NavItem) =>
    item.href === "/"
      ? pathname === "/"
      : item.match
        ? pathname.startsWith(item.match)
        : false;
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
        <div className="container-page flex h-9 items-center justify-between gap-6">
          <p className="flex min-w-0 items-center gap-2.5">
            <Ticket
              className="size-4 shrink-0 -rotate-12 text-brand-300"
              aria-hidden
            />
            <span className="truncate">{th("tagline")}</span>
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
        <div className="container-page flex h-[72px] items-center gap-6">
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
              className="hidden h-10 px-5 sm:inline-flex"
            >
              {accountLabel}
            </ButtonLink>
            <ButtonLink
              href={createHref}
              className="hidden h-10 px-6 md:inline-flex"
            >
              {th("createEvent")}
            </ButtonLink>
            <button
              type="button"
              className="grid size-10 place-items-center rounded-lg text-ink-800 hover:bg-ink-100 min-[1360px]:hidden"
              onClick={() => setOpen((o) => !o)}
              aria-expanded={open}
              aria-label={th("menu")}
            >
              {open ? <X className="size-6" /> : <Menu className="size-6" />}
            </button>
          </div>
        </div>

        {/* ---- Mobile menu ---- */}
        {open && (
          <div className="max-h-[calc(100vh-6.75rem)] overflow-y-auto border-t border-ink-100 bg-white min-[1360px]:hidden">
            <nav
              className="container-page flex flex-col gap-0.5 py-3"
              aria-label="Mobile"
            >
              {nav.map((item) => (
                <MobileItem
                  key={item.label}
                  item={item}
                  active={isActive(item)}
                />
              ))}
              <div className="mt-3 flex flex-wrap items-center gap-3 border-t border-ink-100 pt-4">
                <LanguageSwitcher />
                <ButtonLink href={accountHref} variant="outline" size="sm">
                  {accountLabel}
                </ButtonLink>
                <ButtonLink href={createHref} size="sm">
                  {th("createEvent")}
                </ButtonLink>
              </div>
              <div className="mt-4 flex flex-col gap-2 text-sm text-ink-600">
                <a
                  href={`tel:${site.phone.replace(/\s/g, "")}`}
                  className="flex items-center gap-2"
                >
                  <Phone className="size-4 text-brand-600" aria-hidden />
                  {site.phone}
                </a>
                <a
                  href={`mailto:${site.email}`}
                  className="flex items-center gap-2"
                >
                  <Mail className="size-4 text-brand-600" aria-hidden />
                  {site.email}
                </a>
                <SocialLinks className="mt-1 text-brand-700" />
              </div>
            </nav>
          </div>
        )}
      </div>
    </header>
  );
}
