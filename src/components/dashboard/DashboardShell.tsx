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

  const groups: { label?: string; items: NavItem[] }[] = [
    { items: [{ href: "/organizer", label: t("nav.dashboard"), icon: LayoutDashboard, exact: true }] },
    {
      label: t("nav.groups.manage"),
      items: [
        { href: "/organizer/events", label: t("nav.events"), icon: CalendarDays, exact: true },
        { href: "/organizer/events/new", label: t("nav.create"), icon: PlusSquare },
        { href: "/organizer/orders", label: t("nav.short.orders"), icon: Ticket },
        { href: "/organizer/attendees", label: t("nav.attendees"), icon: Users },
      ],
    },
    {
      label: t("nav.groups.finance"),
      items: [
        { href: "/organizer/payouts", label: t("nav.short.payouts"), icon: Wallet },
        { href: "/organizer/reports", label: t("nav.short.reports"), icon: BarChart3 },
      ],
    },
    {
      label: t("nav.groups.account"),
      items: [
        { href: "/organizer/profile", label: t("nav.short.profile"), icon: UserRound },
        { href: "/organizer/settings", label: t("nav.settings"), icon: Settings },
        { href: "/contact?subject=support#contact-form", label: t("nav.support"), icon: Headphones, exact: true },
      ],
    },
  ];
  const nav = groups.flatMap((g) => g.items);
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
      <div className="container-page grid gap-6 py-5 sm:py-6 lg:grid-cols-[240px_minmax(0,1fr)] lg:gap-7 lg:py-7">
        {/* Sidebar (desktop): light brand tint, grouped links, user card at the bottom; sized to fit the screen. */}
        <aside className="hidden lg:block">
          <div className="sticky top-[92px] flex max-h-[calc(100svh-108px)] flex-col overflow-hidden rounded-2xl bg-gradient-to-b from-brand-50 via-white to-brand-50/60 ring-1 ring-brand-100">
            <nav className="min-h-0 flex-1 overflow-y-auto px-2.5 py-3 [scrollbar-width:none]" aria-label={t("nav.dashboard")}>
              {groups.map((g, gi) => (
                <div key={gi} className={cn(gi > 0 && "mt-2 border-t border-brand-100/80 pt-2")}>
                  {g.label && <p className="px-3 pb-1 pt-0.5 text-[11px] font-semibold uppercase tracking-wider text-ink-400">{g.label}</p>}
                  <ul className="space-y-0.5">
                    {g.items.map((item) => {
                      const active = isActive(item);
                      return (
                        <li key={item.href}>
                          <Link
                            href={item.href}
                            aria-current={active ? "page" : undefined}
                            className={cn(
                              "relative flex h-9 items-center gap-3 rounded-xl px-3 text-sm font-medium transition-colors",
                              active
                                ? "bg-white font-semibold text-brand-700 shadow-[0_2px_10px_rgb(91_33_182/0.10)] ring-1 ring-brand-100 before:absolute before:inset-y-1.5 before:left-0 before:w-1 before:rounded-full before:bg-brand-600"
                                : "text-ink-700 hover:bg-white/70 hover:text-brand-700",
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

            <div className="m-2.5 mt-0 flex items-center gap-3 rounded-xl bg-white p-2.5 shadow-sm ring-1 ring-brand-100">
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
