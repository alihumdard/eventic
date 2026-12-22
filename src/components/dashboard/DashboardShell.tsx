"use client";

import { useEffect } from "react";
import { useTranslations } from "next-intl";
import {
  BadgeCheck,
  BarChart3,
  CalendarDays,
  Clock3,
  Headphones,
  LayoutDashboard,
  Loader2,
  LogOut,
  PlusSquare,
  Settings,
  ShieldAlert,
  Ticket,
  UserRound,
  Users,
  Wallet,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { Link, usePathname, useRouter } from "@/i18n/navigation";
import { homeForRole, useAuth } from "@/lib/auth";
import { cn } from "@/lib/cn";
import type { Role } from "@/lib/types";

type NavItem = { href: string; label: string; icon: LucideIcon; exact?: boolean };

export function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]!.toUpperCase())
    .join("");
}

/** Sidebar + guard for the signed-in areas. Visitors go to login; other roles go to their own home. */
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

  const allowed = !!user && (user.role === role || user.role === "super_admin");

  useEffect(() => {
    if (loading) return;
    if (!user) router.replace(`/auth/login?next=${encodeURIComponent(pathname)}`);
    else if (!allowed) router.replace(homeForRole(user.role));
  }, [loading, user, allowed, pathname, router]);

  if (loading || !allowed) {
    return (
      <div className="grid min-h-[60vh] place-items-center bg-ink-50" role="status">
        <span className="flex items-center gap-2 text-sm text-ink-500">
          <Loader2 className="size-5 animate-spin text-brand-600" aria-hidden />
          {t("loading")}
        </span>
      </div>
    );
  }

  const nav: NavItem[] = [
    { href: "/organizer", label: t("nav.dashboard"), icon: LayoutDashboard, exact: true },
    { href: "/organizer/events", label: t("nav.events"), icon: CalendarDays, exact: true },
    { href: "/organizer/events/new", label: t("nav.create"), icon: PlusSquare },
    { href: "/organizer/orders", label: t("nav.orders"), icon: Ticket },
    { href: "/organizer/attendees", label: t("nav.attendees"), icon: Users },
    { href: "/organizer/payouts", label: t("nav.payouts"), icon: Wallet },
    { href: "/organizer/reports", label: t("nav.reports"), icon: BarChart3 },
    { href: "/organizer/profile", label: t("nav.profile"), icon: UserRound },
    { href: "/organizer/settings", label: t("nav.settings"), icon: Settings },
  ];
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
    <div className="bg-ink-50/60">
      <div className="container-page grid gap-6 py-5 sm:py-6 lg:grid-cols-[250px_minmax(0,1fr)] lg:gap-7 lg:py-7">
        {/* Sidebar (desktop) */}
        <aside className="hidden lg:block">
          <div className="sticky top-[124px] space-y-4">
            <div className="flex items-center gap-3 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-ink-100">
              <span className="grid size-12 shrink-0 place-items-center rounded-full bg-gradient-to-br from-brand-500 to-purple-600 font-display text-base font-bold text-white">
                {initials(user.name)}
              </span>
              <span className="min-w-0">
                <span className="block truncate font-semibold text-ink-900">{user.name}</span>
                <span className="block text-xs text-ink-500">{t("role.organizer")}</span>
                {status && (
                  <span className={cn("mt-0.5 flex items-center gap-1 text-xs font-medium", status.cls)}>
                    <status.icon className="size-3.5" aria-hidden />
                    {status.text}
                  </span>
                )}
              </span>
            </div>

            <nav className="rounded-2xl bg-white p-2 shadow-sm ring-1 ring-ink-100" aria-label={t("nav.dashboard")}>
              <ul className="space-y-0.5">
                {nav.map((item) => {
                  const active = isActive(item);
                  return (
                    <li key={item.href}>
                      <Link
                        href={item.href}
                        aria-current={active ? "page" : undefined}
                        className={cn(
                          "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors",
                          active
                            ? "bg-gradient-to-r from-brand-600 to-purple-600 text-white shadow-[0_8px_18px_rgb(91_33_182/0.25)]"
                            : "text-ink-700 hover:bg-brand-50 hover:text-brand-700",
                        )}
                      >
                        <item.icon className="size-[18px] shrink-0" aria-hidden />
                        {item.label}
                      </Link>
                    </li>
                  );
                })}
                <li className="mt-1 border-t border-ink-100 pt-1">
                  <button
                    type="button"
                    onClick={signOut}
                    className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-ink-600 transition-colors hover:bg-red-50 hover:text-red-700"
                  >
                    <LogOut className="size-[18px]" aria-hidden />
                    {t("nav.logout")}
                  </button>
                </li>
              </ul>
            </nav>

            <div className="rounded-2xl bg-brand-50 p-4 text-center ring-1 ring-brand-100">
              <Headphones className="mx-auto size-7 text-brand-600" aria-hidden />
              <p className="mt-2 font-display font-extrabold text-ink-900">{t("help.title")}</p>
              <p className="mt-1 text-xs text-ink-600">{t("help.text")}</p>
              <Link
                href="/contact?subject=support#contact-form"
                className="mt-3 inline-flex h-9 items-center rounded-lg border border-brand-600 bg-white px-4 text-sm font-semibold text-brand-700 transition-colors hover:bg-brand-600 hover:text-white"
              >
                {t("help.cta")}
              </Link>
            </div>
          </div>
        </aside>

        {/* Mobile / tablet: scrollable tab bar instead of the sidebar */}
        <nav className="-mx-4 overflow-x-auto px-4 sm:-mx-6 sm:px-6 lg:hidden [scrollbar-width:none]" aria-label={t("nav.dashboard")}>
          <ul className="flex w-max gap-2">
            {nav.map((item) => {
              const active = isActive(item);
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "flex h-10 items-center gap-2 whitespace-nowrap rounded-full px-4 text-sm font-medium transition-colors",
                      active ? "bg-brand-600 text-white" : "bg-white text-ink-700 ring-1 ring-ink-100 hover:text-brand-700",
                    )}
                  >
                    <item.icon className="size-4" aria-hidden />
                    {item.label}
                  </Link>
                </li>
              );
            })}
            <li>
              <button
                type="button"
                onClick={signOut}
                className="flex h-10 items-center gap-2 whitespace-nowrap rounded-full bg-white px-4 text-sm font-medium text-ink-600 ring-1 ring-ink-100"
              >
                <LogOut className="size-4" aria-hidden />
                {t("nav.logout")}
              </button>
            </li>
          </ul>
        </nav>

        <div className="min-w-0">{children}</div>
      </div>
    </div>
  );
}
