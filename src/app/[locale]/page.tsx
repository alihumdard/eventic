import { getTranslations, setRequestLocale } from "next-intl/server";
import { api } from "@/lib/api";
import type { EventSummary, Paginated } from "@/lib/types";

// Temporary setup page. Screen 01 (home) replaces it in the design steps.
export default async function SetupPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("setup");

  let total: number | null = null;
  try {
    const res = await api<Paginated<EventSummary>>("/events?per_page=1", { locale, revalidate: 30 });
    total = res.meta.total;
  } catch {
    total = null;
  }

  return (
    <main className="container-page flex min-h-screen flex-col items-center justify-center gap-6 py-16 text-center">
      <div className="bg-brand-gradient rounded-card w-full max-w-2xl px-8 py-12 text-white shadow-card">
        <p className="text-sm tracking-[0.2em] uppercase opacity-80">EvenTIC</p>
        <h1 className="mt-3 text-3xl font-bold sm:text-4xl">{t("title")}</h1>
        <p className="mt-4 text-brand-100">{t("subtitle")}</p>
      </div>
      <p className={total === null ? "text-danger-600" : "text-success-600"}>
        {total === null ? t("apiDown") : t("apiOk", { count: total })}
      </p>
    </main>
  );
}
