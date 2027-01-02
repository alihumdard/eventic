import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { PosClose } from "@/components/pos/PosClose";

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "dashboard.pos" });
  return { title: t("closing.meta") };
}

/** Screen N3: close the till and end-of-day report. */
export default async function PosClosePage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <PosClose />;
}
