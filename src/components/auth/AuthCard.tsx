import { getTranslations } from "next-intl/server";
import { ArrowLeft } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { Link } from "@/i18n/navigation";

type Props = {
  icon: LucideIcon;
  title: string;
  text: string;
  children: React.ReactNode;
};

/** Screens 12–13 (forgot / reset): one short form in a centred card on a light background. */
export async function AuthCard({ icon: Icon, title, text, children }: Props) {
  const t = await getTranslations("auth");

  return (
    <section className="relative isolate flex items-center overflow-hidden bg-brand-50/70 py-8 sm:py-10 lg:min-h-[calc(100svh-108px)] lg:py-6">
      {/* Soft brand blobs so the page does not feel empty. */}
      <div className="absolute -left-32 -top-32 -z-10 size-[420px] rounded-full bg-brand-200/50 blur-3xl" aria-hidden />
      <div className="absolute -bottom-40 -right-24 -z-10 size-[460px] rounded-full bg-fuchsia-200/40 blur-3xl" aria-hidden />

      <div className="container-page">
        <div className="mx-auto w-full max-w-[460px] rounded-3xl bg-white p-6 shadow-[0_24px_60px_rgb(46_16_101/0.12)] ring-1 ring-brand-100 sm:px-8 sm:py-7">
          <div className="text-center">
            <span className="mx-auto grid size-12 place-items-center rounded-2xl bg-brand-100 text-brand-600">
              <Icon className="size-6" aria-hidden />
            </span>
            <h1 className="mt-3 font-display text-[22px] font-extrabold leading-tight text-ink-900 text-balance sm:text-2xl">{title}</h1>
            <p className="mt-2 text-sm leading-relaxed text-ink-600">{text}</p>
          </div>
          <div className="mt-5">{children}</div>
          <div className="mt-5 border-t border-ink-100 pt-4 text-center">
            <Link
              href="/auth/login"
              className="group inline-flex items-center gap-1.5 text-sm font-semibold text-brand-700 transition-colors hover:text-brand-800"
            >
              <ArrowLeft className="size-4 transition-transform group-hover:-translate-x-0.5" aria-hidden />
              {t("backToLogin")}
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
