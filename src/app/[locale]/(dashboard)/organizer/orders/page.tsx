import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { OrganizerOrders } from "@/components/dashboard/orders/OrganizerOrders";

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "dashboard.orders" });
  return { title: t("meta") };
}

/** Screen 28: bookings and orders. */
export default async function OrdersPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <OrganizerOrders />;
}
