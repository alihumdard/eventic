import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { PaymentLogos } from "@/components/PaymentLogos";
import { SocialLinks } from "@/components/SocialLinks";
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
        { href: "/organizers", label: nav("organizers") },
        { href: "/about", label: nav("about") },
        { href: "/contact", label: nav("contact") },
      ],
    },
    {
      title: t("solutions"),
      links: [
        { href: "/organizers", label: t("eventManagement") },
        { href: "/organizers", label: t("boxOffice") },
        { href: "/organizers", label: t("accessControl") },
        { href: "/organizers", label: t("salesReports") },
        { href: "/organizers", label: t("pricing") },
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
          <Logo light />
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

        <div className="col-span-2 md:col-span-3 lg:col-span-1">
          <h3 className="font-display text-sm font-bold text-white">{t("availableIn")}</h3>
          <div className="mt-4 max-w-60">
            <LanguageSwitcher variant="full" />
          </div>
          <PaymentLogos size="sm" className="mt-5 max-w-sm lg:max-w-64" />
        </div>
      </div>

      <div className="border-t border-white/10">
        <div className="container-page flex flex-col gap-2 py-5 text-xs text-brand-300 sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} EvenTIC. {t("rights")}</p>
          <p>{t("signature")}</p>
        </div>
      </div>
    </footer>
  );
}
