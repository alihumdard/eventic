import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { ScanScreen } from "@/components/scan/ScanScreen";

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "dashboard.scan" });
  return { title: t("meta") };
}

/** Screen 34: QR scanner and ticket verification. */
export default async function ScanPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <ScanScreen />;
}
