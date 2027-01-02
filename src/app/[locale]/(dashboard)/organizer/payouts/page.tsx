import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { OrganizerPayouts } from "@/components/dashboard/payouts/OrganizerPayouts";

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "dashboard.payouts" });
  return { title: t("meta") };
}

/** Screen 30: payouts and earnings. */
export default async function PayoutsPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <OrganizerPayouts />;
}
