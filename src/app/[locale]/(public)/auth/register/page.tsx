import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { BarChart3, CalendarDays, QrCode, Ticket } from "lucide-react";
import { AuthShell } from "@/components/auth/AuthShell";
import { RegisterForm } from "@/components/auth/RegisterForm";

type Props = {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ type?: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "auth.register" });
  return { title: t("metaTitle"), description: t("metaDescription") };
}

/** Screen 11: create an account (buyer or organizer; ?type=organizer preselects organizer). */
export default async function RegisterPage({ params, searchParams }: Props) {
  const { locale } = await params;
  const { type } = await searchParams;
  setRequestLocale(locale);
  const t = await getTranslations("auth");

  return (
    <AuthShell
      tab="register"
      heroTitle={t("register.heroA")}
      heroText={t("register.heroText")}
      features={[
        { icon: CalendarDays, label: t("login.features.create") },
        { icon: Ticket, label: t("login.features.sell") },
        { icon: QrCode, label: t("login.features.checkin") },
        { icon: BarChart3, label: t("login.features.track") },
      ]}
      title={t("register.title")}
      text={t("register.text")}
      quickLabel={t("trust.setup")}
    >
      <RegisterForm initialType={type === "organizer" ? "organizer" : "buyer"} />
    </AuthShell>
  );
}
