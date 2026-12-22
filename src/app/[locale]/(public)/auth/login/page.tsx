import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { BarChart3, CalendarDays, QrCode, Ticket } from "lucide-react";
import { AuthShell } from "@/components/auth/AuthShell";
import { LoginForm } from "@/components/auth/LoginForm";

type Props = {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ next?: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "auth.login" });
  return { title: t("metaTitle"), description: t("metaDescription"), robots: { index: false } };
}

/** Screen 10: login. */
export default async function LoginPage({ params, searchParams }: Props) {
  const { locale } = await params;
  const { next } = await searchParams;
  setRequestLocale(locale);
  const t = await getTranslations("auth.login");

  return (
    <AuthShell
      tab="login"
      heroTitle={t("welcomeA")}
      heroText={t("heroText")}
      features={[
        { icon: CalendarDays, label: t("features.create") },
        { icon: Ticket, label: t("features.sell") },
        { icon: QrCode, label: t("features.checkin") },
        { icon: BarChart3, label: t("features.track") },
      ]}
      title={t("title")}
      text={t("text")}
    >
      <LoginForm next={next} />
    </AuthShell>
  );
}
