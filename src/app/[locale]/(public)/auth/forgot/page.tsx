import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { LockKeyhole } from "lucide-react";
import { AuthCard } from "@/components/auth/AuthCard";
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
    <AuthCard icon={LockKeyhole} title={t("title")} text={t("text")}>
      <ForgotForm defaultEmail={email ?? ""} />
    </AuthCard>
  );
}
