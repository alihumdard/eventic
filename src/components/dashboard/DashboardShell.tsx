"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import {
  BadgeCheck,
  BarChart3,
  CalendarDays,
  Clock3,
  ExternalLink,
  Headphones,
  LayoutDashboard,
  Loader2,
  LogOut,
  Menu,
  PlusSquare,
  Search,
  Settings,
  ShieldAlert,
  Ticket,
  UserRound,
  Users,
  Wallet,
  X,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { Link, usePathname, useRouter } from "@/i18n/navigation";
import { homeForRole, useAuth } from "@/lib/auth";
import { cn } from "@/lib/cn";
import type { Role } from "@/lib/types";
import { LanguageSwitcher } from "@/components/layout/LanguageSwitcher";
import { Logo } from "@/components/layout/Logo";

type NavItem = { href: string; label: string; icon: LucideIcon; exact?: boolean };
type NavGroup = { label?: string; items: NavItem[] };

export function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]!.toUpperCase())
    .join("");
}

/**
 * App layout for the signed-in areas: full-height sidebar (logo, grouped links that scroll, user card
 * pinned at the bottom) and a top bar with section search, language and the user. On phones the
 * sidebar is a drawer. Visitors go to login; other roles go to their own home.
 */
export function DashboardShell({
  role,
  orgStatus,
  children,
}: {
  role: Role;
  /** Organizer verification status, shown under the name. */
  orgStatus?: string | null;
  children: React.ReactNode;
}) {
  const t = useTranslations("dashboard");
  const { user, loading, logout } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const [drawer, setDrawer] = useState(false);

  const allowed = !!user && (user.role === role || user.role === "super_admin");

  useEffect(() => {
    if (loading) return;
    if (!user) router.replace(`/auth/login?next=${encodeURIComponent(pathname)}`);
    else if (!allowed) router.replace(homeForRole(user.role));
  }, [loading, user, allowed, pathname, router]);

  // Close the phone drawer after navigating.
  useEffect(() => setDrawer(false), [pathname]);

  const groups: NavGroup[] = useMemo(
    () => [
      { items: [{ href: "/organizer", label: t("nav.dashboard"), icon: LayoutDashboard, exact: true }] },
      {
        label: t("nav.groups.manage"),
        items: [
          { href: "/organizer/events", label: t("nav.events"), icon: CalendarDays, exact: true },
          { href: "/organizer/events/new", label: t("nav.create"), icon: PlusSquare },
          { href: "/organizer/orders", label: t("nav.orders"), icon: Ticket },
          { href: "/organizer/attendees", label: t("nav.attendees"), icon: Users },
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
          { href: "/organizer/profile", label: t("nav.profile"), icon: UserRound },
          { href: "/organizer/settings", label: t("nav.settings"), icon: Settings },
          { href: "/contact?subject=support#contact-form", label: t("nav.support"), icon: Headphones, exact: true },
        ],
      },
    ],
    [t],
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

  const isActive = (i: NavItem) => (i.exact ? pathname === i.href : pathname === i.href || pathname.startsWith(i.href + "/"));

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

  return (
    <div className="min-h-screen bg-ink-50/70 lg:pl-64">
      {/* Phone drawer backdrop */}
      {drawer && <button type="button" aria-label={t("top.close")} onClick={() => setDrawer(false)} className="fixed inset-0 z-40 bg-ink-950/40 lg:hidden" />}

      {/* Sidebar */}
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-50 flex w-72 flex-col border-r border-ink-100 bg-white transition-transform duration-200 lg:w-64 lg:translate-x-0",
          drawer ? "translate-x-0 shadow-2xl" : "-translate-x-full",
        )}
      >
        <div className="flex h-16 shrink-0 items-center justify-between border-b border-ink-100 px-5">
          <Logo />
          <button
            type="button"
            onClick={() => setDrawer(false)}
            aria-label={t("top.close")}
            className="grid size-9 place-items-center rounded-lg text-ink-500 hover:bg-ink-50 lg:hidden"
          >
            <X className="size-5" aria-hidden />
          </button>
        </div>

        <nav className="min-h-0 flex-1 overflow-y-auto px-3 py-3 [scrollbar-width:thin]" aria-label={t("nav.dashboard")}>
          {groups.map((g, gi) => (
            <div key={gi} className={cn(gi > 0 && "mt-3 border-t border-ink-100 pt-3")}>
              {g.label && <p className="px-3 pb-1.5 text-[11px] font-semibold uppercase tracking-wider text-ink-400">{g.label}</p>}
              <ul className="space-y-0.5">
                {g.items.map((item) => {
                  const active = isActive(item);
                  return (
                    <li key={item.href}>
                      <Link
                        href={item.href}
                        aria-current={active ? "page" : undefined}
                        className={cn(
                          "relative flex h-10 items-center gap-3 rounded-xl px-3 text-sm font-medium transition-colors",
                          active
                            ? "bg-brand-50 font-semibold text-brand-700 ring-1 ring-brand-100 before:absolute before:inset-y-2 before:-left-3 before:w-1 before:rounded-r-full before:bg-brand-600"
                            : "text-ink-700 hover:bg-ink-50 hover:text-brand-700",
                        )}
                      >
                        <item.icon className={cn("size-[18px] shrink-0", active ? "text-brand-600" : "text-ink-500")} aria-hidden />
                        <span className="truncate">{item.label}</span>
                      </Link>
                    </li>
                  );
                })}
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
                <span className="block text-xs text-ink-500">{t("role.organizer")}</span>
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
          onClick={() => setDrawer(true)}
          aria-label={t("top.menu")}
          className="grid size-10 shrink-0 place-items-center rounded-lg border border-ink-200 text-ink-700 lg:hidden"
        >
          <Menu className="size-5" aria-hidden />
        </button>

        <SectionSearch items={groups.flatMap((g) => g.items)} />

        <div className="ml-auto flex items-center gap-2 sm:gap-3">
          <Link
            href="/"
            className="hidden h-10 items-center gap-1.5 rounded-lg px-3 text-sm font-medium text-ink-600 transition-colors hover:bg-ink-50 hover:text-brand-700 md:flex"
          >
            <ExternalLink className="size-4" aria-hidden />
            {t("top.viewSite")}
          </Link>
          <LanguageSwitcher />
          <span className="hidden items-center gap-2.5 border-l border-ink-100 pl-3 sm:flex">
            <span className="grid size-9 place-items-center rounded-full bg-gradient-to-br from-brand-500 to-purple-600 text-xs font-bold text-white">
              {initials(user.name)}
            </span>
            <span className="hidden leading-tight xl:block">
              <span className="block max-w-40 truncate text-sm font-semibold text-ink-900">{user.name}</span>
              <span className="block text-xs text-ink-500">{t("role.organizer")}</span>
            </span>
          </span>
        </div>
      </header>

      <main className="px-4 py-5 sm:px-6 sm:py-6 lg:px-8 lg:py-7">{children}</main>
    </div>
  );
}

/** "Go to a section": filters the sidebar links; Enter opens the first match. */
function SectionSearch({ items }: { items: NavItem[] }) {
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
