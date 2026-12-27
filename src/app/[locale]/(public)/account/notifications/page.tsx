import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Notifications } from "@/components/account/Notifications";

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "account.notifications" });
  return { title: t("meta") };
}

/** Screen 19: notifications. */
export default async function NotificationsPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <Notifications />;
}
