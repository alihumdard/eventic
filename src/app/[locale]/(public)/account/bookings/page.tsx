import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { MyBookings } from "@/components/account/MyBookings";

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "account.bookings" });
  return { title: t("meta") };
}

/** Screen 16: the buyer's bookings and tickets. */
export default async function BookingsPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <MyBookings />;
}
