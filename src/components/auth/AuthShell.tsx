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
  /** Label of the second trust item (login: quick access, register: quick setup). */
  quickLabel?: string;
  /** Replaces the coloured "EvenTIC" at the end of the hero title (e.g. "mot de passe ?"). */
  heroAccent?: string;
  /** Icon badge above the form title; the heading is then centred. */
  icon?: LucideIcon;
  children: React.ReactNode;
};

/**
 * Screens 10–13: a split screen. Left: concert photo with the welcome text; right: the form,
 * side by side (no floating card), sized to fit one laptop screen without scrolling.
 */
export async function AuthShell({ tab, heroTitle, heroText, features, title, text, quickLabel, heroAccent, icon: FormIcon, children }: Props) {
  const t = await getTranslations("auth");

  const trust: Feature[] = [
    { icon: ShieldCheck, label: t("trust.secure") },
    { icon: Zap, label: quickLabel ?? t("trust.quick") },
    { icon: MonitorSmartphone, label: t("trust.devices") },
    { icon: Headphones, label: t("trust.support") },
  ];

  const tabs = [
    { key: "login", href: "/auth/login", label: t("tabLogin"), icon: UserRound },
    { key: "register", href: "/auth/register", label: t("tabRegister"), icon: UserPlus },
  ] as const;

  return (
    <>
      <section className="grid bg-white lg:min-h-[calc(100svh-108px)] lg:grid-cols-2">
        {/* Photo side */}
        <div className="relative isolate overflow-hidden bg-brand-950 text-white">
          {/* Mobile: the photo dimmed behind the text. Desktop: the stage at the bottom, fading into the dark top. */}
          <div className="absolute inset-0 -z-10 lg:inset-x-0 lg:bottom-0 lg:top-auto lg:h-[62%] lg:[mask-image:linear-gradient(to_bottom,transparent,black_40%)]">
            <Image
              src="/images/event-hero-concert.jpg"
              alt=""
              fill
              priority
              sizes="(min-width: 1024px) 50vw, 100vw"
              className="object-cover object-[70%_center] opacity-45 lg:object-[68%_35%] lg:opacity-100"
            />
          </div>
          <div className="absolute inset-0 -z-10 bg-gradient-to-b from-brand-950/60 to-brand-950/85 lg:hidden" aria-hidden />
          <div className="flex h-full flex-col justify-start px-4 py-9 sm:px-6 sm:py-12 lg:py-12 lg:pl-10 lg:pr-12 xl:pl-12 min-[1440px]:pl-[calc((100vw_-_1440px)/2_+_3rem)]">
            <h1 className="font-display text-[30px] font-extrabold leading-[1.1] text-balance sm:text-4xl xl:text-5xl">
              {heroTitle}{" "}
              {heroAccent ? (
                <span className="bg-gradient-to-r from-fuchsia-400 to-brand-400 bg-clip-text text-transparent">{heroAccent}</span>
              ) : (
                <span className="whitespace-nowrap">
                  Even<span className="bg-gradient-to-r from-fuchsia-400 to-brand-400 bg-clip-text text-transparent">TIC</span>
                </span>
              )}
            </h1>
            <p className="mt-3 max-w-md text-[15px] text-white/85 sm:text-lg">{heroText}</p>
            <ul className="mt-7 hidden gap-3 sm:grid sm:grid-cols-2 lg:grid-cols-1">
              {features.map(({ icon: Icon, label }) => (
                <li key={label} className="flex items-center gap-3.5">
                  <span className="grid size-11 shrink-0 place-items-center rounded-xl border border-white/20 bg-white/10 backdrop-blur-sm">
                    <Icon className="size-5" aria-hidden />
                  </span>
                  <span className="font-semibold">{label}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Form side */}
        <div className="relative flex items-center bg-gradient-to-br from-white via-white to-brand-50 lg:pl-12">
          <div
            className={cn(
              "mx-auto w-full px-4 py-8 sm:px-6",
              FormIcon
                ? /* One short form (forgot / reset): a narrower card centred in the column. */
                  "max-w-[480px] lg:px-0 lg:py-10"
                : "max-w-[560px] lg:mr-10 lg:ml-auto lg:px-0 lg:py-8 xl:mr-12 min-[1440px]:mr-[calc((100vw_-_1440px)/2_+_3rem)]",
            )}
          >
            <div className={cn(FormIcon && "rounded-3xl bg-white p-6 shadow-[0_20px_50px_rgb(46_16_101/0.10)] ring-1 ring-brand-100 sm:p-9")}>
            {tab && (
              <nav className="grid grid-cols-2 gap-1.5 rounded-2xl bg-brand-50 p-1.5" aria-label={`${t("tabLogin")} / ${t("tabRegister")}`}>
                {tabs.map(({ key, href, label, icon: Icon }) => {
                  const active = key === tab;
                  return (
                    <Link
                      key={key}
                      href={href}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "flex h-11 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl px-2 text-[13px] font-semibold transition-colors min-[400px]:text-sm sm:gap-2 sm:text-[15px]",
                        active
                          ? "bg-gradient-to-r from-brand-600 to-purple-600 text-white shadow-[0_8px_20px_rgb(91_33_182/0.25)]"
                          : "text-ink-700 hover:bg-white hover:text-brand-700",
                      )}
                    >
                      <Icon className="size-4 shrink-0 sm:size-[18px]" aria-hidden />
                      {label}
                    </Link>
                  );
                })}
              </nav>
            )}
            <div className={cn(tab && "mt-5", FormIcon && "text-center")}>
              {FormIcon && (
                <span className="mx-auto mb-4 grid size-14 place-items-center rounded-2xl bg-brand-100 text-brand-600">
                  <FormIcon className="size-7" aria-hidden />
                </span>
              )}
              <h2 className="font-display text-2xl font-extrabold text-ink-900 text-balance sm:text-[26px]">{title}</h2>
              <p className="mt-1.5 text-sm text-ink-600">{text}</p>
            </div>
            <div className="mt-4">{children}</div>
            </div>
          </div>
        </div>
      </section>

      <section className="border-t border-brand-100 bg-brand-50/60">
        <ul className="container-page grid grid-cols-2 gap-y-5 py-6 lg:grid-cols-4 lg:divide-x lg:divide-brand-100">
          {trust.map(({ icon: Icon, label }) => (
            <li key={label} className="flex flex-col items-center gap-2 px-2 text-center text-sm font-semibold text-ink-800 sm:flex-row sm:justify-center sm:gap-3 sm:text-[15px]">
              <Icon className="size-6 shrink-0 text-brand-600" aria-hidden />
              {label}
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
