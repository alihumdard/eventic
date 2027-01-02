import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { PaymentLogos } from "@/components/PaymentLogos";
import { SocialLinks } from "@/components/SocialLinks";
import { InstallButton } from "@/components/pwa/InstallButton";
import { LanguageSwitcher } from "./LanguageSwitcher";
import { Logo } from "./Logo";

export async function Footer() {
  const t = await getTranslations("footer");
  const nav = await getTranslations("nav");

  const columns = [
    {
      title: t("quickLinks"),
      links: [
        { href: "/", label: nav("home") },
        { href: "/events", label: nav("events") },
        { href: "/how-it-works", label: nav("howItWorks") },
        { href: "/organizers", label: nav("organizers") },
        { href: "/about", label: nav("about") },
        { href: "/contact", label: nav("contact") },
      ],
    },
    {
      title: t("solutions"),
      links: [
        { href: "/organizers#solutions", label: t("eventManagement") },
        { href: "/organizers#solutions", label: t("boxOffice") },
        { href: "/organizers#solutions", label: t("accessControl") },
        { href: "/organizers#solutions", label: t("salesReports") },
        { href: "/pricing", label: t("pricing") },
      ],
    },
    {
      title: t("support"),
      links: [
        { href: "/contact", label: nav("contact") },
        { href: "/about", label: nav("about") },
        { href: "/auth/login", label: nav("login") },
        { href: "/auth/register", label: nav("register") },
      ],
    },
  ];

  return (
    <footer className="bg-brand-950 text-brand-100">
      <div className="container-page grid grid-cols-2 gap-x-6 gap-y-10 py-12 md:grid-cols-3 lg:grid-cols-[1.4fr_1fr_1fr_1fr_1.3fr] lg:py-14">
        <div className="col-span-2 max-w-sm md:col-span-3 lg:col-span-1 lg:max-w-xs">
          <Logo light size="h-28 lg:h-32" />
          <p className="mt-4 text-sm leading-relaxed text-brand-200">{t("about")}</p>
          <SocialLinks className="mt-5 gap-4 text-white" iconClassName="size-5" />
        </div>

        {columns.map((col) => (
          <div key={col.title}>
            <h3 className="font-display text-sm font-bold text-white">{col.title}</h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              {col.links.map((l) => (
                <li key={l.label}>
                  <Link href={l.href} className="text-brand-200 transition-colors hover:text-white">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}

        {/* Phones and tablets: language sits next to "Support" and payments get a full-width row.
            Desktop: both stack in the last column ("max-lg:contents" lets the children join the grid). */}
        <div className="max-lg:contents">
          <div>
            <h3 className="font-display text-sm font-bold text-white">
              <span className="lg:hidden">{t("language")}</span>
              <span className="hidden lg:inline">{t("availableIn")}</span>
            </h3>
            <div className="mt-4 max-w-60">
              <LanguageSwitcher variant="full" />
            </div>
            <InstallButton variant="footer" />
          </div>
          <div className="col-span-2 md:col-span-3 lg:mt-5">
            <h3 className="font-display text-sm font-bold text-white lg:sr-only">{t("acceptedPayments")}</h3>
            <PaymentLogos size="sm" className="mt-4 max-w-sm lg:mt-0 lg:max-w-64" />
          </div>
        </div>
      </div>

      {/* Bottom bar */}
      <div className="border-t border-white/10 bg-black/15">
        <div className="container-page flex flex-col items-center gap-1.5 py-5 text-center text-xs sm:flex-row sm:justify-between sm:text-left">
          <p className="text-brand-200">
            © {new Date().getFullYear()} <span translate="no" className="font-semibold text-white">EvenTIC</span>. {t("rights")}
          </p>
          <p className="flex flex-wrap justify-center gap-x-4 gap-y-1 text-brand-200 sm:order-last">
            <Link href="/legal/terms" className="hover:text-white">
              {t("terms")}
            </Link>
            <Link href="/legal/privacy" className="hover:text-white">
              {t("privacy")}
            </Link>
          </p>
          <p className="max-w-xs text-brand-300 sm:max-w-none">{t("signature")}</p>
        </div>
      </div>
    </footer>
  );
}
