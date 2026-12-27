"use client";

// The buyer's account area (mock 16): website header and footer, with an account sidebar.
// Organizers can buy tickets too, so they see their bookings here as well.
import { useEffect } from "react";
import { useTranslations } from "next-intl";
import { Bell, Headphones, Loader2, LogOut, Ticket, UserRound, type LucideIcon } from "lucide-react";
import Image from "next/image";
import { Link, usePathname, useRouter } from "@/i18n/navigation";
import { buttonClasses } from "@/components/ui/Button";
import { homeForRole, useAuth } from "@/lib/auth";
import { cn } from "@/lib/cn";

const NAV: { href: string; key: string; icon: LucideIcon }[] = [
  { href: "/account/bookings", key: "bookings", icon: Ticket },
  { href: "/account/notifications", key: "notifications", icon: Bell },
  { href: "/account/profile", key: "profile", icon: UserRound },
];
const ALLOWED = ["buyer", "organizer", "super_admin"];

export function AccountShell({ children }: { children: React.ReactNode }) {
  const t = useTranslations("account");
  const { user, loading, logout } = useAuth();
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    if (loading) return;
    if (!user) router.replace(`/auth/login?next=${encodeURIComponent(pathname)}`);
    else if (!ALLOWED.includes(user.role)) router.replace(homeForRole(user.role));
  }, [loading, user, pathname, router]);

  if (loading || !user || !ALLOWED.includes(user.role)) {
    return (
      <div className="grid min-h-[50vh] place-items-center bg-ink-50/60" role="status">
        <Loader2 className="size-6 animate-spin text-brand-500" aria-label={t("loading")} />
      </div>
    );
  }

  const initials = user.name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]?.toUpperCase()).join("");

  async function signOut() {
    await logout();
    router.replace("/");
  }

  return (
    <div className="bg-ink-50/60 py-6 sm:py-8">
      <div className="container-page grid grid-cols-1 items-start gap-6 lg:grid-cols-[250px_minmax(0,1fr)]">
        <aside className="space-y-4 lg:sticky lg:top-24">
          <div className="rounded-2xl border border-ink-100 bg-white p-4 shadow-sm">
            <div className="flex items-center gap-3">
              <span className="relative flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-full bg-gradient-to-br from-brand-500 to-fuchsia-500 text-base font-bold text-white">
                {user.avatar_url ? <Image src={user.avatar_url} alt="" fill sizes="48px" className="object-cover" unoptimized /> : initials}
              </span>
              <div className="min-w-0">
                <p className="truncate font-bold text-ink-900">{user.name}</p>
                <p className="truncate text-sm text-ink-500">{user.email}</p>
              </div>
            </div>
            <nav className="mt-4 flex gap-1 overflow-x-auto border-t border-ink-100 pt-3 lg:flex-col">
              {NAV.map(({ href, key, icon: Icon }) => {
                const active = pathname === href || pathname.startsWith(`${href}/`);
                return (
                  <Link
                    key={href}
                    href={href}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "flex h-10 shrink-0 items-center gap-3 rounded-lg px-3 text-sm font-medium transition-colors",
                      active ? "bg-brand-600 text-white shadow-sm" : "text-ink-700 hover:bg-brand-50 hover:text-brand-700",
                    )}
                  >
                    <Icon className="size-[18px]" aria-hidden />
                    {t(`nav.${key}`)}
                    {key === "notifications" && !!user.unread_notifications && (
                      <span className={cn("ml-auto rounded-full px-1.5 text-xs font-bold tabular-nums", active ? "bg-white text-brand-700" : "bg-brand-600 text-white")}>
                        {user.unread_notifications}
                      </span>
                    )}
                  </Link>
                );
              })}
              <button
                type="button"
                onClick={signOut}
                className="flex h-10 shrink-0 items-center gap-3 rounded-lg px-3 text-sm font-medium text-ink-700 transition-colors hover:bg-red-50 hover:text-red-600 lg:mt-2 lg:border-t lg:border-ink-100 lg:pt-1"
              >
                <LogOut className="size-[18px]" aria-hidden />
                {t("nav.logout")}
              </button>
            </nav>
          </div>
          <div className="hidden rounded-2xl border border-brand-100 bg-brand-50/70 p-5 text-center lg:block">
            <Headphones className="mx-auto size-8 text-brand-600" aria-hidden />
            <p className="mt-2 font-bold text-ink-900">{t("helpTitle")}</p>
            <p className="mt-1 text-sm text-ink-600">{t("helpText")}</p>
            <Link href="/contact?subject=support#contact-form" className={buttonClasses("outline", "sm", "mt-4 w-full bg-white")}>
              {t("helpCta")}
            </Link>
          </div>
        </aside>
        <div className="min-w-0">{children}</div>
      </div>
    </div>
  );
}
