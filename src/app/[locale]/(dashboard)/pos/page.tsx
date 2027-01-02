import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { PosScreen } from "@/components/pos/PosScreen";

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "dashboard.pos" });
  return { title: t("meta") };
}

/** Screen 33: box office point of sale. */
export default async function PosPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <PosScreen />;
}
