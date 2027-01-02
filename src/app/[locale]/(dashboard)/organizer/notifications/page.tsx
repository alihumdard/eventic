import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { OrganizerNotifications } from "@/components/dashboard/OrganizerNotifications";

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "account.notifications" });
  return { title: t("meta") };
}

/** Section 8: the organizer's sales alerts, payout decisions and account notices. */
export default async function Page({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <OrganizerNotifications />;
}
