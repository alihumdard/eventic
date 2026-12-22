import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { OrganizerDashboard } from "@/components/dashboard/OrganizerDashboard";

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "dashboard.organizer" });
  return { title: t("metaTitle") };
}

/** Screen 21: organizer dashboard. */
export default async function OrganizerPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <OrganizerDashboard />;
}
