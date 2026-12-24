import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { MyEvents } from "@/components/dashboard/events/MyEvents";

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "dashboard.events" });
  return { title: t("meta") };
}

/** Screen 27: the organizer's events. */
export default async function MyEventsPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <MyEvents />;
}
