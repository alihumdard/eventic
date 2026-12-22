import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { LockKeyhole, ShieldCheck, Zap } from "lucide-react";
import { AuthShell } from "@/components/auth/AuthShell";
import { ForgotForm } from "@/components/auth/ForgotForm";

type Props = {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ email?: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "auth.forgot" });
  return { title: t("metaTitle"), description: t("metaDescription"), robots: { index: false } };
}

/** Screen 12: forgot password (sends the reset link by email). */
export default async function ForgotPage({ params, searchParams }: Props) {
  const { locale } = await params;
  const { email } = await searchParams;
  setRequestLocale(locale);
  const t = await getTranslations("auth.forgot");

  return (
    <AuthShell
      tab={null}
      icon={LockKeyhole}
      heroTitle={t("heroA")}
      heroAccent={t("heroAccent")}
      heroText={t("heroText")}
      features={[
        { icon: LockKeyhole, label: t("features.secure") },
        { icon: Zap, label: t("features.quick") },
        { icon: ShieldCheck, label: t("features.safe") },
      ]}
      title={t("title")}
      text={t("text")}
      quickLabel={t("trustQuick")}
    >
      <ForgotForm defaultEmail={email ?? ""} />
    </AuthShell>
  );
}
