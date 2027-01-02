"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import {
  BadgeCheck,
  Bell,
  BarChart3,
  CalendarDays,
  ChevronDown,
  Clock3,
  ExternalLink,
  Globe,
  Headphones,
  LayoutDashboard,
  Loader2,
  LogOut,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  PlusSquare,
  Receipt,
  Search,
  Settings,
  ShieldAlert,
  Ticket,
  UserRound,
  Users,
  Wallet,
  X,
  UserCog,
  ClipboardCheck,
  ScanLine,
  Store,
  Building2,
  Newspaper,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { Link, usePathname, useRouter } from "@/i18n/navigation";
import { homeForRole, useAuth } from "@/lib/auth";
import { cn } from "@/lib/cn";
import type { Role } from "@/lib/types";
import { LanguageSwitcher } from "@/components/layout/LanguageSwitcher";
import { InstallButton } from "@/components/pwa/InstallButton";
import { Logo } from "@/components/layout/Logo";

type NavLeaf = { href: string; label: string; icon: LucideIcon; exact?: boolean; match?: (path: string) => boolean };
type NavParent = { key: string; label: string; icon: LucideIcon; children: NavLeaf[] };
type NavEntry = NavLeaf | NavParent;
type NavGroup = { label?: string; items: NavEntry[] };

const isParent = (e: NavEntry): e is NavParent => "children" in e;
const COLLAPSE_KEY = "eventic_sidebar_hidden";

export function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]!.toUpperCase())
    .join("");
}

/**
 * App layout for the signed-in areas: full-height sidebar (logo, grouped links with sub-menus that
 * scroll, user card pinned at the bottom) and a top bar (menu toggle, section search, language, user
 * menu). On phones the sidebar is a drawer; on desktop it can be hidden. Visitors go to login; other
 * roles go to their own home.
 */
export function DashboardShell({
  role,
  orgStatus,
  children,
}: {
  /** Who may see this page (the super admin always may). */
  role: Role | Role[];
  /** Organizer verification status, shown under the name. */
  orgStatus?: string | null;
  children: React.ReactNode;
}) {
  const t = useTranslations("dashboard");
  const { user, loading, logout, refresh } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const [drawer, setDrawer] = useState(false);
  const [hidden, setHidden] = useState(false);

  const roles = Array.isArray(role) ? role : [role];
  const allowed = !!user && (roles.includes(user.role) || user.role === "super_admin");
  const staff = user?.role === "box_office" || user?.role === "gate";

  useEffect(() => {
    if (loading) return;
    if (!user) router.replace(`/auth/login?next=${encodeURIComponent(pathname)}`);
    else if (!allowed) router.replace(homeForRole(user.role));
  }, [loading, user, allowed, pathname, router]);

  useEffect(() => setHidden(window.localStorage.getItem(COLLAPSE_KEY) === "1"), []);
  // Organizers: keep the bell's unread count fresh (sales alerts arrive while the page is open).
  const isOrganizer = user?.role === "organizer";
  useEffect(() => {
    if (!isOrganizer) return;
    const id = window.setInterval(() => document.visibilityState === "visible" && refresh(), 60_000);
    return () => window.clearInterval(id);
  }, [isOrganizer, refresh]);
  // Close the phone drawer after navigating.
  useEffect(() => setDrawer(false), [pathname]);

  const groups: NavGroup[] = useMemo(
    () =>
      staff
        ? [
            {
              items:
                user?.role === "gate"
                  ? [{ href: "/scan", label: t("nav.scan"), icon: ScanLine, exact: true }]
                  : [
                      { href: "/pos", label: t("nav.pos"), icon: Store, exact: true },
                      { href: "/pos/close", label: t("nav.posClose"), icon: ClipboardCheck },
                    ],
            },
            { items: [{ href: "/contact?subject=support#contact-form", label: t("nav.support"), icon: Headphones, exact: true }] },
          ]
        : user?.role === "super_admin"
          ? [
              { items: [{ href: "/admin", label: t("nav.dashboard"), icon: LayoutDashboard, exact: true }] },
              {
                label: t("nav.groups.platform"),
                items: [
                  { href: "/admin/organizers", label: t("nav.adminOrganizers"), icon: Building2 },
                  { href: "/admin/events", label: t("nav.adminEvents"), icon: CalendarDays },
                  { href: "/admin/payouts", label: t("nav.adminPayouts"), icon: Wallet },
                  { href: "/admin/content", label: t("nav.adminContent"), icon: Newspaper },
                  { href: "/admin/settings", label: t("nav.adminSettings"), icon: Settings },
                ],
              },
              {
                label: t("nav.groups.operations"),
                items: [
                  { href: "/pos", label: t("nav.pos"), icon: Store, exact: true },
                  { href: "/scan", label: t("nav.scan"), icon: ScanLine, exact: true },
                ],
              },
              { items: [{ href: "/contact?subject=support#contact-form", label: t("nav.support"), icon: Headphones, exact: true }] },
            ]
          : [
      { items: [{ href: "/organizer", label: t("nav.dashboard"), icon: LayoutDashboard, exact: true }] },
      {
        label: t("nav.groups.manage"),
        items: [
          {
            key: "events",
            label: t("nav.eventsGroup"),
            icon: CalendarDays,
            children: [
              { href: "/organizer/events", label: t("nav.events"), icon: CalendarDays, match: (p) => p === "/organizer/events" || /^\/organizer\/events\/\d+/.test(p) },
              { href: "/organizer/events/new", label: t("nav.create"), icon: PlusSquare },
            ],
          },
          {
            key: "sales",
            label: t("nav.salesGroup"),
            icon: Receipt,
            children: [
              { href: "/organizer/orders", label: t("nav.orders"), icon: Ticket },
              { href: "/organizer/attendees", label: t("nav.attendees"), icon: Users },
            ],
          },
          { href: "/organizer/staff", label: t("nav.staff"), icon: UserCog },
          { href: "/pos", label: t("nav.pos"), icon: Store, exact: true },
          { href: "/scan", label: t("nav.scan"), icon: ScanLine, exact: true },
        ],
      },
      {
        label: t("nav.groups.finance"),
        items: [
          { href: "/organizer/payouts", label: t("nav.payouts"), icon: Wallet },
          { href: "/organizer/reports", label: t("nav.reports"), icon: BarChart3 },
        ],
      },
      {
        label: t("nav.groups.account"),
        items: [
          { href: "/organizer/notifications", label: t("nav.notifications"), icon: Bell },
          { href: "/organizer/profile", label: t("nav.profile"), icon: UserRound },
          { href: "/organizer/settings", label: t("nav.settings"), icon: Settings },
          { href: "/contact?subject=support#contact-form", label: t("nav.support"), icon: Headphones, exact: true },
        ],
      },
    ],
    [t, staff, user?.role],
  );

  if (loading || !allowed) {
    return (
      <div className="grid min-h-screen place-items-center bg-ink-50" role="status">
        <span className="flex items-center gap-2 text-sm text-ink-500">
          <Loader2 className="size-5 animate-spin text-brand-600" aria-hidden />
          {t("loading")}
        </span>
      </div>
    );
  }

  const isActive = (i: NavLeaf) =>
    i.match ? i.match(pathname) : i.exact ? pathname === i.href : pathname === i.href || pathname.startsWith(i.href + "/");
  const leaves = groups.flatMap((g) => g.items.flatMap((e) => (isParent(e) ? e.children : [e])));

  const status =
    orgStatus === "verified"
      ? { icon: BadgeCheck, text: t("role.verified"), cls: "text-emerald-600" }
      : orgStatus === "suspended"
        ? { icon: ShieldAlert, text: t("role.suspended"), cls: "text-red-600" }
        : orgStatus
          ? { icon: Clock3, text: t("role.pending"), cls: "text-amber-600" }
          : null;

  async function signOut() {
    await logout();
    router.replace("/auth/login");
  }

  function toggleMenu() {
    if (window.matchMedia("(min-width: 1024px)").matches) {
      const next = !hidden;
      setHidden(next);
      window.localStorage.setItem(COLLAPSE_KEY, next ? "1" : "0");
    } else {
      setDrawer(true);
    }
  }

  return (
    <div className={cn("min-h-screen bg-ink-50/70 transition-[padding] duration-200", !hidden && "lg:pl-64")}>
      {/* Phone drawer backdrop */}
      {drawer && <button type="button" aria-label={t("top.close")} onClick={() => setDrawer(false)} className="fixed inset-0 z-40 bg-ink-950/40 lg:hidden" />}

      {/* Sidebar */}
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-50 flex w-72 flex-col border-r border-ink-100 bg-white transition-transform duration-200 lg:w-64",
          drawer ? "translate-x-0 shadow-2xl" : "-translate-x-full",
          hidden ? "lg:-translate-x-full" : "lg:translate-x-0",
        )}
      >
        <div className="flex h-16 shrink-0 items-center gap-2 border-b border-ink-100 pl-5 pr-3">
          {/* Logo; a small "view website" icon shows beside it on hover (always on touch screens). */}
          <div className="group/logo flex min-w-0 flex-1 items-center justify-between gap-2">
            <Logo />
            <a
              href="/"
              target="_blank"
              rel="noopener"
              title={t("top.viewSite")}
              aria-label={t("top.viewSite")}
              className="grid size-7 place-items-center rounded-lg bg-brand-50 text-brand-600 outline-none transition duration-200 hover:bg-brand-600 hover:text-white focus-visible:opacity-100 lg:pointer-events-none lg:opacity-0 lg:group-hover/logo:pointer-events-auto lg:group-hover/logo:opacity-100"
            >
              <Globe className="size-4" aria-hidden />
            </a>
          </div>
          <button
            type="button"
            onClick={() => setDrawer(false)}
            aria-label={t("top.close")}
            className="grid size-9 place-items-center rounded-lg text-ink-500 hover:bg-ink-50 lg:hidden"
          >
            <X className="size-5" aria-hidden />
          </button>
        </div>

        <nav className="min-h-0 flex-1 overflow-y-auto px-3 py-3 [scrollbar-color:var(--color-ink-200)_transparent] [scrollbar-width:thin]" aria-label={t("nav.dashboard")}>
          {groups.map((g, gi) => (
            <div key={gi} className={cn(gi > 0 && "mt-3 border-t border-ink-100 pt-3")}>
              {g.label && <p className="px-3 pb-1.5 text-[11px] font-semibold uppercase tracking-wider text-ink-400">{g.label}</p>}
              <ul className="space-y-0.5">
                {g.items.map((entry) =>
                  isParent(entry) ? (
                    <NavSub key={entry.key} entry={entry} isActive={isActive} />
                  ) : (
                    <li key={entry.href}>
                      <NavLink item={entry} active={isActive(entry)} />
                    </li>
                  ),
                )}
              </ul>
            </div>
          ))}
        </nav>

        <div className="shrink-0 border-t border-ink-100 p-3">
          <div className="flex items-center gap-3 rounded-xl bg-ink-50 p-2.5">
            <span className="grid size-10 shrink-0 place-items-center rounded-full bg-gradient-to-br from-brand-500 to-purple-600 text-sm font-bold text-white">
              {initials(user.name)}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-semibold text-ink-900">{user.name}</span>
              {status ? (
                <span className={cn("flex items-center gap-1 text-xs font-medium", status.cls)}>
                  <status.icon className="size-3.5 shrink-0" aria-hidden />
                  <span className="truncate">{status.text}</span>
                </span>
              ) : (
                <span className="block text-xs text-ink-500">{t(`role.${user.role === "super_admin" ? "admin" : user.role}`)}</span>
              )}
            </span>
            <button
              type="button"
              onClick={signOut}
              title={t("nav.logout")}
              aria-label={t("nav.logout")}
              className="grid size-9 shrink-0 place-items-center rounded-lg text-red-600 transition-colors hover:bg-red-50"
            >
              <LogOut className="size-[18px]" aria-hidden />
            </button>
          </div>
        </div>
      </aside>

      {/* Top bar */}
      <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-ink-100 bg-white/90 px-4 backdrop-blur sm:px-6 lg:px-8">
        <button
          type="button"
          onClick={toggleMenu}
          aria-label={hidden ? t("top.expand") : t("top.collapse")}
          title={hidden ? t("top.expand") : t("top.collapse")}
          className="grid size-10 shrink-0 place-items-center rounded-lg border border-ink-200 text-ink-600 transition-colors hover:border-brand-200 hover:text-brand-700 lg:border-transparent"
        >
          <Menu className="size-5 lg:hidden" aria-hidden />
          {hidden ? <PanelLeftOpen className="hidden size-5 lg:block" aria-hidden /> : <PanelLeftClose className="hidden size-5 lg:block" aria-hidden />}
        </button>

        <SectionSearch items={leaves} />

        <div className="ml-auto flex items-center gap-2 sm:gap-3">
          <InstallButton />
          {isOrganizer && (
            <Link
              href="/organizer/notifications"
              aria-label={t("nav.notifications")}
              title={t("nav.notifications")}
              className="relative grid size-10 shrink-0 place-items-center rounded-lg text-ink-600 transition-colors hover:bg-brand-50 hover:text-brand-700"
            >
              <Bell className="size-5" aria-hidden />
              {!!user.unread_notifications && (
                <span className="absolute right-1 top-1 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-red-500 px-1 text-[10px] font-bold leading-none text-white ring-2 ring-white">
                  {user.unread_notifications > 99 ? "99+" : user.unread_notifications}
                </span>
              )}
            </Link>
          )}
          <LanguageSwitcher />
          <UserMenu name={user.name} role={t(`role.${user.role === "super_admin" ? "admin" : user.role}`)} staff={staff} onSignOut={signOut} />
        </div>
      </header>

      <main className="px-4 py-5 sm:px-6 sm:py-6 lg:px-8 lg:py-7">
        <InstallButton variant="banner" />
        {children}
      </main>
    </div>
  );
}

// Sidebar items: no focus outline on click (keyboard focus shows the same tint as hover);
// the open or current item keeps a tinted pill with a bar on its left edge, as in the reference.
const NAV_ITEM =
  "group relative flex items-center gap-3 overflow-hidden rounded-xl px-3 text-sm font-medium outline-none transition-colors hover:bg-brand-50/70 hover:text-brand-700 focus-visible:bg-brand-50 focus-visible:text-brand-700";
const NAV_ON =
  "bg-brand-50 font-semibold text-brand-700 before:absolute before:inset-y-0 before:left-0 before:w-[3px] before:bg-brand-600";

function NavLink({ item, active, sub = false }: { item: NavLeaf; active: boolean; sub?: boolean }) {
  return (
    <Link
      href={item.href}
      aria-current={active ? "page" : undefined}
      className={cn(
        NAV_ITEM,
        sub ? "h-9 pl-3" : "h-10",
        active ? (sub ? "bg-brand-50 font-semibold text-brand-700" : NAV_ON) : "text-ink-700",
      )}
    >
      {sub ? (
        <span className={cn("size-1.5 shrink-0 rounded-full transition-colors", active ? "bg-fuchsia-500" : "bg-ink-300 group-hover:bg-brand-400")} aria-hidden />
      ) : (
        <item.icon className={cn("size-[18px] shrink-0 transition-colors", active ? "text-brand-600" : "text-ink-500 group-hover:text-brand-600")} aria-hidden />
      )}
      <span className="truncate">{item.label}</span>
    </Link>
  );
}

/** A link with sub-links: opens and closes smoothly; open by default when one of its pages is shown. */
function NavSub({ entry, isActive }: { entry: NavParent; isActive: (i: NavLeaf) => boolean }) {
  const childActive = entry.children.some(isActive);
  const [open, setOpen] = useState(childActive);
  const id = useId();

  useEffect(() => {
    if (childActive) setOpen(true);
  }, [childActive]);

  return (
    <li>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-controls={id}
        className={cn(NAV_ITEM, "h-10 w-full text-left", open || childActive ? NAV_ON : "text-ink-700")}
      >
        <entry.icon
          className={cn("size-[18px] shrink-0 transition-colors", open || childActive ? "text-brand-600" : "text-ink-500 group-hover:text-brand-600")}
          aria-hidden
        />
        <span className="flex-1 truncate">{entry.label}</span>
        <ChevronDown className={cn("size-4 shrink-0 transition-transform duration-200", open ? "rotate-180 text-brand-600" : "text-ink-400")} aria-hidden />
      </button>
      <div id={id} className={cn("grid transition-[grid-template-rows,opacity] duration-200", open ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0")}>
        <ul className="ml-5 space-y-0.5 overflow-hidden border-l border-brand-100 pl-2" inert={!open}>
          <li className="h-1" aria-hidden />
          {entry.children.map((c) => (
            <li key={c.href}>
              <NavLink item={c} active={isActive(c)} sub />
            </li>
          ))}
          <li className="h-1" aria-hidden />
        </ul>
      </div>
    </li>
  );
}

/** Avatar, name and role; opens a small menu (profile, settings, website, log out). */
function UserMenu({ name, role, staff, onSignOut }: { name: string; role: string; staff: boolean; onSignOut: () => void }) {
  const t = useTranslations("dashboard");
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const pathname = usePathname();

  useEffect(() => {
    const close = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", esc);
    };
  }, []);
  useEffect(() => setOpen(false), [pathname]);

  const item = "flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-sm text-ink-700 transition-colors hover:bg-brand-50 hover:text-brand-700";

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-haspopup="menu"
        aria-label={t("top.account")}
        className="flex items-center gap-2.5 rounded-xl py-1 pl-1 pr-1 transition-colors hover:bg-ink-50 sm:border-l sm:border-ink-100 sm:pl-3 sm:pr-2"
      >
        <span className="grid size-9 place-items-center rounded-full bg-gradient-to-br from-brand-500 to-purple-600 text-xs font-bold text-white">
          {initials(name)}
        </span>
        <span className="hidden text-left leading-tight xl:block">
          <span className="block max-w-40 truncate text-sm font-semibold text-ink-900">{name}</span>
          <span className="block text-xs text-ink-500">{role}</span>
        </span>
        <ChevronDown className={cn("hidden size-4 text-ink-400 transition-transform sm:block", open && "rotate-180")} aria-hidden />
      </button>

      {open && (
        <div role="menu" className="absolute right-0 top-full z-40 mt-2 w-60 rounded-xl border border-ink-100 bg-white p-1.5 shadow-lg">
          <div className="border-b border-ink-100 px-3 pb-2.5 pt-1.5">
            <p className="truncate text-sm font-semibold text-ink-900">{name}</p>
            <p className="text-xs text-ink-500">{role}</p>
          </div>
          <div className="py-1">
            {!staff && (
              <>
                <Link role="menuitem" href="/organizer/profile" className={item}>
                  <UserRound className="size-4 text-ink-500" aria-hidden />
                  {t("nav.profile")}
                </Link>
                <Link role="menuitem" href="/organizer/settings" className={item}>
                  <Settings className="size-4 text-ink-500" aria-hidden />
                  {t("nav.settings")}
                </Link>
              </>
            )}
            <Link role="menuitem" href="/" className={item}>
              <ExternalLink className="size-4 text-ink-500" aria-hidden />
              {t("top.viewSite")}
            </Link>
          </div>
          <div className="border-t border-ink-100 pt-1">
            <button role="menuitem" type="button" onClick={onSignOut} className={cn(item, "text-red-600 hover:bg-red-50 hover:text-red-700")}>
              <LogOut className="size-4" aria-hidden />
              {t("nav.logout")}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

/** "Go to a section": filters the sidebar links; Enter opens the first match. */
function SectionSearch({ items }: { items: NavLeaf[] }) {
  const t = useTranslations("dashboard.top");
  const router = useRouter();
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const close = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);

  const norm = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  const matches = items.filter((i) => norm(i.label).includes(norm(q.trim())));

  function go(href: string) {
    setOpen(false);
    setQ("");
    router.push(href);
  }

  return (
    <div ref={ref} className="relative w-full max-w-sm">
      <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-ink-400" aria-hidden />
      <input
        type="search"
        value={q}
        onChange={(e) => {
          setQ(e.target.value);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && matches[0]) go(matches[0].href);
          if (e.key === "Escape") setOpen(false);
        }}
        placeholder={t("search")}
        aria-label={t("search")}
        className="h-10 w-full rounded-full border border-ink-200 bg-white pl-10 pr-4 text-sm text-ink-900 outline-none transition-colors placeholder:text-ink-400 focus:border-brand-400 focus:ring-2 focus:ring-brand-100"
      />
      {open && (
        <ul className="absolute inset-x-0 top-full z-40 mt-2 max-h-80 overflow-y-auto rounded-xl border border-ink-100 bg-white p-1.5 shadow-lg">
          {matches.length === 0 ? (
            <li className="px-3 py-2 text-sm text-ink-500">{t("noMatch")}</li>
          ) : (
            matches.map((i) => (
              <li key={i.href}>
                <button
                  type="button"
                  onClick={() => go(i.href)}
                  className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-sm text-ink-700 hover:bg-brand-50 hover:text-brand-700"
                >
                  <i.icon className="size-4 shrink-0 text-ink-500" aria-hidden />
                  {i.label}
                </button>
              </li>
            ))
          )}
        </ul>
      )}
    </div>
  );
}
