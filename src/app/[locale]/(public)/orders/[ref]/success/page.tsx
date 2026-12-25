// Screen 15: payment success / booking confirmation with the QR e-tickets (PDF section 8.1, step 7).
// The order is read with its access key (?key=), so the link works without an account.
import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { OrderSuccess } from "@/components/checkout/OrderSuccess";

type Props = {
  params: Promise<{ locale: string; ref: string }>;
  searchParams: Promise<{ key?: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "orderSuccess" });
  return { title: t("meta"), robots: { index: false } };
}

export default async function OrderSuccessPage({ params, searchParams }: Props) {
  const { locale, ref } = await params;
  setRequestLocale(locale);
  const { key } = await searchParams;
  return <OrderSuccess reference={ref} accessKey={key ?? ""} />;
}
