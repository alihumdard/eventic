import Image from "next/image";
import { getTranslations } from "next-intl/server";
import { Headphones, MonitorSmartphone, ShieldCheck, UserPlus, UserRound, Zap } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";

type Feature = { icon: LucideIcon; label: string };

type Props = {
  /** Which tab is active; null hides the tabs (forgot / reset). */
  tab: "login" | "register" | null;
  /** Hero title: plain text, then "EvenTIC" with the brand colouring. */
  heroTitle: string;
  heroText: string;
  features: Feature[];
  title: string;
  text: string;
  children: React.ReactNode;
};

/** Screens 10–13: dark concert hero on the left, white form card on the right, trust strip below. */
export async function AuthShell({ tab, heroTitle, heroText, features, title, text, children }: Props) {
  const t = await getTranslations("auth");

  const trust: Feature[] = [
    { icon: ShieldCheck, label: t("trust.secure") },
    { icon: Zap, label: t("trust.quick") },
    { icon: MonitorSmartphone, label: t("trust.devices") },
    { icon: Headphones, label: t("trust.support") },
  ];

  const tabs = [
    { key: "login", href: "/auth/login", label: t("tabLogin"), icon: UserRound },
    { key: "register", href: "/auth/register", label: t("tabRegister"), icon: UserPlus },
  ] as const;

  return (
    <>
      <section className="relative isolate overflow-hidden bg-brand-50">
        {/* Dark half with the concert photo (full width on mobile, left 58% on desktop). */}
        <div className="absolute inset-x-0 top-0 -z-10 h-[460px] bg-brand-950 sm:h-[420px] lg:inset-y-0 lg:right-auto lg:h-auto lg:w-[58%]">
          <Image
            src="/images/event-hero-concert.jpg"
            alt=""
            fill
            priority
            sizes="(min-width: 1024px) 58vw, 100vw"
            className="object-cover object-[30%_center] opacity-70 lg:object-[35%_bottom] lg:opacity-100"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-brand-950/85 via-brand-950/70 to-brand-950/90 lg:bg-gradient-to-b lg:from-brand-950 lg:from-25% lg:via-brand-950/60 lg:via-55% lg:to-brand-950/5" />
          <div className="absolute inset-y-0 right-0 hidden w-40 bg-gradient-to-r from-transparent via-brand-500/35 to-brand-50 lg:block" />
        </div>
        {/* Soft blob behind the card, as in the mockup. */}
        <div className="absolute -right-24 top-16 -z-10 hidden size-[420px] rounded-full bg-brand-200/40 blur-3xl lg:block" aria-hidden />

        <div className="mx-auto grid max-w-7xl gap-10 px-4 pb-12 pt-10 sm:px-6 sm:pt-14 lg:grid-cols-[1fr_minmax(0,560px)] lg:items-start lg:gap-12 lg:px-8 lg:py-20">
          <div className="text-white lg:pt-6">
            <h1 className="font-display text-[32px] font-extrabold leading-[1.1] text-balance sm:text-5xl lg:text-[56px]">
              {heroTitle}{" "}
              <span className="whitespace-nowrap">
                Even<span className="bg-gradient-to-r from-fuchsia-400 to-brand-400 bg-clip-text text-transparent">TIC</span>
              </span>
            </h1>
            <p className="mt-4 max-w-md text-base text-white/85 sm:text-lg">{heroText}</p>
            <ul className="mt-8 hidden gap-4 sm:grid sm:grid-cols-2 lg:grid-cols-1">
              {features.map(({ icon: Icon, label }) => (
                <li key={label} className="flex items-center gap-4">
                  <span className="grid size-12 shrink-0 place-items-center rounded-xl border border-white/20 bg-white/10 backdrop-blur-sm">
                    <Icon className="size-6" aria-hidden />
                  </span>
                  <span className="font-semibold">{label}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-2xl bg-white p-5 shadow-[0_24px_60px_rgb(46_16_101/0.18)] sm:p-8">
            {tab && (
              <nav className="grid grid-cols-2 gap-3" aria-label={t("tabLogin") + " / " + t("tabRegister")}>
                {tabs.map(({ key, href, label, icon: Icon }) => {
                  const active = key === tab;
                  return (
                    <Link
                      key={key}
                      href={href}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "flex h-12 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl px-2 text-[13px] font-semibold transition-colors min-[400px]:text-sm sm:h-14 sm:gap-2 sm:text-base",
                        active
                          ? "bg-gradient-to-r from-brand-600 to-purple-600 text-white shadow-[0_10px_24px_rgb(91_33_182/0.25)]"
                          : "bg-brand-50 text-ink-800 hover:bg-brand-100 hover:text-brand-700",
                      )}
                    >
                      <Icon className="size-4 shrink-0 sm:size-5" aria-hidden />
                      {label}
                    </Link>
                  );
                })}
              </nav>
            )}
            <div className={cn("text-center", tab && "mt-7")}>
              <h2 className="font-display text-2xl font-extrabold text-ink-900 text-balance sm:text-[28px]">{title}</h2>
              <p className="mx-auto mt-2 max-w-sm text-sm text-ink-600 sm:text-base">{text}</p>
            </div>
            <div className="mt-7">{children}</div>
          </div>
        </div>
      </section>

      <section className="bg-white pb-14 pt-8 sm:pt-10">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <ul className="grid grid-cols-2 gap-y-6 rounded-2xl bg-brand-50/70 px-2 py-6 sm:px-4 lg:grid-cols-4 lg:divide-x lg:divide-brand-100 lg:py-7">
          {trust.map(({ icon: Icon, label }) => (
            <li key={label} className="flex flex-col items-center gap-2 px-2 text-center text-sm font-semibold text-ink-800 sm:flex-row sm:justify-center sm:gap-3 sm:text-base">
              <Icon className="size-7 shrink-0 text-brand-600" aria-hidden />
              {label}
            </li>
          ))}
        </ul>
        </div>
      </section>
    </>
  );
}
