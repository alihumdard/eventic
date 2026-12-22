import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { KeyRound } from "lucide-react";
import { AuthCard } from "@/components/auth/AuthCard";
import { ResetForm } from "@/components/auth/ResetForm";

type Props = {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ token?: string; email?: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "auth.reset" });
  return { title: t("metaTitle"), description: t("metaDescription"), robots: { index: false } };
}

/** Screen 13: reset password, opened from the emailed link (?token=&email=). */
export default async function ResetPage({ params, searchParams }: Props) {
  const { locale } = await params;
  const { token, email } = await searchParams;
  setRequestLocale(locale);
  const t = await getTranslations("auth.reset");

  return (
    <AuthCard icon={KeyRound} title={t("title")} text={t("text")}>
      <ResetForm token={token ?? ""} email={email ?? ""} />
    </AuthCard>
  );
}
