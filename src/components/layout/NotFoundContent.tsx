import { useTranslations } from "next-intl";
import { ArrowRight, Home, TicketX } from "lucide-react";
import { Link } from "@/i18n/navigation";

/** The 404 message, shared by the website (with header/footer) and the bare fallback. */
export function NotFoundContent() {
  const t = useTranslations("errors");
  return (
    <main className="container-page flex min-h-[60vh] flex-col items-center justify-center py-16 text-center sm:py-24">
      <span className="grid size-20 place-items-center rounded-3xl bg-brand-50 text-brand-600 ring-1 ring-brand-100">
        <TicketX className="size-10" aria-hidden />
      </span>
      <p className="mt-6 bg-gradient-to-r from-brand-600 to-fuchsia-500 bg-clip-text font-display text-7xl font-extrabold text-transparent sm:text-8xl">404</p>
      <h1 className="mt-2 font-display text-2xl font-extrabold text-ink-900 sm:text-3xl">{t("notFoundTitle")}</h1>
      <p className="mt-2 max-w-md text-ink-500">{t("notFoundText")}</p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link
          href="/"
          className="inline-flex h-12 items-center gap-2 rounded-xl bg-gradient-to-r from-brand-600 to-purple-600 px-6 text-sm font-semibold text-white shadow-[0_10px_24px_rgb(91_33_182/0.25)] transition hover:shadow-[0_14px_30px_rgb(91_33_182/0.32)]"
        >
          <Home className="size-4" aria-hidden />
          {t("backHome")}
        </Link>
        <Link
          href="/events"
          className="inline-flex h-12 items-center gap-2 rounded-xl border border-brand-600 bg-white px-6 text-sm font-semibold text-brand-700 transition-colors hover:bg-brand-50"
        >
          {t("browseEvents")}
          <ArrowRight className="size-4" aria-hidden />
        </Link>
      </div>
    </main>
  );
}
